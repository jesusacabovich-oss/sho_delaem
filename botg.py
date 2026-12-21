"""Planner for private Telegram chats with optional Mini App login."""
import json, os, sqlite3, time, urllib.request, urllib.error
import subprocess, sys, shutil, re
from pathlib import Path
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
DATABASE = Path(os.environ.get('RAILWAY_VOLUME_MOUNT_PATH') or ROOT) / 'planner.db'
URL = 'https://jesusacabovich-oss.github.io/sho_delaem/planner.html'
def connect(path):
    db = sqlite3.connect(path)
    db.executescript("""
    CREATE TABLE IF NOT EXISTS users(id integer primary key, tz text, tasks text);
    CREATE TABLE IF NOT EXISTS sent(user_id integer,key text,primary key(user_id,key));
    CREATE TABLE IF NOT EXISTS receipts(uid integer,mid integer,primary key(uid,mid));
    """)
    db.execute("CREATE TABLE IF NOT EXISTS locale(uid integer primary key, lang text)")
    languages.update(db.execute("SELECT uid,lang FROM locale"))
    return db

def checked(task):
    if not isinstance(task,dict): raise ValueError()
    i=task['id']
    if type(i)!=int or not 0<i<2**53: raise ValueError()
    if task.get('remove') is True: return {'id':i,'remove':True}
    t={k:task.get(k,'') for k in ('title','note','date','time')}
    if any(type(s)!=str for s in t.values()): raise ValueError()
    if not t['title'].strip() or len(t['title'])>120 or len(t['note'])>500: raise ValueError()
    if t['date']: datetime.strptime(t['date'],'%Y-%m-%d')
    if t['time']: datetime.strptime(t['time'],'%H:%M')
    if type(task['done'])!=bool or task['remind'] not in (0,15,60,1440): raise ValueError()
    return dict(t,id=i,done=task['done'],remind=int(task['remind']))

def read(db,uid):
    row=db.execute('SELECT tasks FROM users WHERE id=?',(uid,)).fetchone()
    return json.loads(row[0]) if row else []

def apply(db,uid,mid,payload):
    tz=payload['tz']
    ZoneInfo(tz)
    changes=[checked(t) for t in payload['changes']]
    if not changes: raise ValueError()
    with db:
        if not db.execute('INSERT OR IGNORE INTO receipts VALUES (?,?)',(uid,mid)).rowcount:
            return
        items={t['id']:t for t in read(db,uid)}
        for t in changes:
            if t.get('remove'): items.pop(t['id'],None)
            else: items[t['id']]=t
        db.execute('INSERT OR REPLACE INTO users VALUES (?,?,?)',
                   (uid,tz,json.dumps(list(items.values()),ensure_ascii=False)))

def api(method,**params):
    req=urllib.request.Request('https://api.telegram.org/bot'+TOKEN+'/'+method,
        json.dumps(params).encode(),{'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=22) as r:
        return json.load(r)['result']

messages={
'ru':('Открыть планер','Открой планер кнопкой внизу. После правок нажми «Отправить боту».','Сохранено изменений','Всего задач','Осталось','Повтори отправку'),
'uk':('Відкрити планер','Відкрий планер кнопкою внизу. Після змін натисни «Надіслати боту».','Збережено змін','Усього завдань','Залишилося','Повтори надсилання'),
'en':('Open planner','Open the planner below. After making changes, tap Send to bot.','Changes saved','Total tasks','Remaining','Please send again'),
'fr':('Ouvrir l’agenda','Ouvrez l’agenda ci-dessous. Après modification, appuyez sur « Envoyer au bot ».','Modifications enregistrées','Total des tâches','À faire','Veuillez réessayer')}
languages={}
cloud_mode=False
def send(uid,text):
    label=messages[languages.get(uid,'ru')][0]
    kb=dict(keyboard=[[dict(text=label,web_app=dict(url=URL))]],resize_keyboard=True,is_persistent=True)
    if cloud_mode:
        kb=dict(inline_keyboard=[[dict(text=label,web_app=dict(url=URL))]])
    return api('sendMessage',chat_id=uid,text=text,reply_markup=kb,disable_notification=not text.startswith('⏰'))

def export(uid,tasks):
    import uuid
    sep=uuid.uuid4().hex
    data=(f'--{sep}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n{uid}\r\n'
          f'--{sep}\r\nContent-Disposition: form-data; name="disable_notification"\r\n\r\ntrue\r\n'
          f'--{sep}\r\nContent-Disposition: form-data; name="document"; filename="tasks.json"\r\n'
          'Content-Type: application/json\r\n\r\n'+json.dumps(tasks,ensure_ascii=False)+f'\r\n--{sep}--\r\n')
    req=urllib.request.Request('https://api.telegram.org/bot'+TOKEN+'/sendDocument',data.encode(),
        {'Content-Type':'multipart/form-data; boundary='+sep})
    with urllib.request.urlopen(req,timeout=30) as r: r.read()

def handle(db,m):
    if m.get('chat',{}).get('type')!='private': return
    uid=m['chat']['id']
    lang=m.get('from',{}).get('language_code','ru').split('-')[0]
    languages.setdefault(uid,lang if lang in messages else 'ru')
    tr=messages[languages[uid]]
    cmd=m.get('text','').split('@')[0]
    if 'web_app_data' in m:
        try:
            p=json.loads(m['web_app_data']['data'])
            apply(db,uid,m['message_id'],p)
            if p.get('lang') in messages:
                languages[uid]=p['lang']
                tr=messages[p['lang']]
                with db: db.execute('INSERT OR REPLACE INTO locale VALUES (?,?)',(uid,p['lang']))
        except (ValueError,TypeError,KeyError,OverflowError):
            print('Invalid task update. Nothing saved.')
        return
    if cmd=='/export': return export(uid,read(db,uid))
    if cmd=='/status':
        tasks=read(db,uid)
        return send(uid,f'{tr[3]}: {len(tasks)}. {tr[4]}: {sum(not t.get("done") for t in tasks)}.')
    if cmd in ('/start','/help'):
        send(uid,tr[1]+'\n/status · /export')
retry={}
def reminders(db,now):
    for uid,name,raw in db.execute('SELECT * FROM users').fetchall():
        try: tz=ZoneInfo(name); tasks=json.loads(raw)
        except Exception: continue
        for t in tasks:
            try:
                if t.get('done') or not t.get('date'): continue
                clock=t.get('time') or '09:00'
                due=datetime.fromisoformat(t['date']+'T'+clock).replace(tzinfo=tz).astimezone(timezone.utc)-timedelta(minutes=t.get('remind') or 0)
                if not due<=now<due+timedelta(hours=6): continue
                key=f"{t['id']}:{t.get('date')}:{t.get('time')}:{t.get('remind',0)}"
                pair=(uid,key)
                if retry.get(pair,0)>time.time() or db.execute('SELECT 1 FROM sent WHERE user_id=? AND key=?',pair).fetchone(): continue
                retry[pair]=time.time()+60
                send(uid,f"⏰ {t['title']}\n{t['date']} {clock}\n{t.get('note','')}".strip())
                with db: db.execute('INSERT OR IGNORE INTO sent VALUES (?,?)',pair)
                retry.pop(pair,None)
            except Exception as e: print('Reminder issue:',type(e).__name__)

def launch_login(token):
    global cloud_mode
    credentials=os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
    inline=os.getenv('FIREBASE_SERVICE_ACCOUNT_JSON')
    if not credentials and not inline:
        print('Local mode: Firebase signer is not configured.')
        return
    signer=json.loads(inline or Path(credentials).read_text(encoding='utf-8-sig'))
    if signer.get('project_id')!='shozadela-773c7' or not signer.get('private_key'):
        raise ValueError('Check Firebase signer')
    node=shutil.which('node') or str(Path(sys.executable).parent.parent/'node/bin/node.exe')
    env=dict(os.environ,BOT_ID=token.split(':')[0],APP_ORIGIN='https://jesusacabovich-oss.github.io',
             PLANNER_PYTHON=sys.executable,PORT=os.environ['PORT'] if os.getenv('RAILWAY_SERVICE_ID') else '8788')
    env.pop('BOT_TOKEN',None)
    service=subprocess.Popen([node,'server/login.mjs'],cwd=ROOT,env=env)
    if os.getenv('RAILWAY_SERVICE_ID'):
        cloud_mode=os.getenv('TELEGRAM_LOGIN_ENABLED')=='1'
        return service
    config=(ROOT/'telegram-config.js').read_text(encoding='utf8')
    cloud_mode=bool(re.search(r"""window\.telegramLoginUrl\s*=\s*['"]https://[^'"]+/telegram-login['"]""",config))
    return service

last_poll = 0

def main():
    global TOKEN
    if os.getenv('RAILWAY_SERVICE_ID'):
        standby=os.getenv('PLANNER_STANDBY')=='1'
        if standby or not (os.getenv('FIREBASE_SERVICE_ACCOUNT_JSON') or os.getenv('GOOGLE_APPLICATION_CREDENTIALS')):
            import threading
            from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
            class Standby(BaseHTTPRequestHandler):
                def log_message(self, *args):
                    pass
                def do_GET(self):
                    if self.path!='/health':
                        return self.send_error(404)
                    ready=last_poll and time.monotonic()-last_poll < 60
                    self.send_response(200 if standby or ready else 503)
                    self.send_header('Cache-Control','no-store')
                    self.send_header('Content-Type','application/json')
                    self.end_headers()
                    state='standby' if standby else 'polling' if ready else 'waiting'
                    self.wfile.write(json.dumps({'status':state}).encode())
            server=ThreadingHTTPServer(('0.0.0.0',int(os.environ['PORT'])),Standby)
            if standby:
                print('Standby: polling and login disabled.')
                return server.serve_forever()
            threading.Thread(target=server.serve_forever,daemon=True).start()
        if not os.getenv('RAILWAY_VOLUME_MOUNT_PATH') or not DATABASE.is_file():
            raise RuntimeError('Mount the volume and restore planner.db before starting the bot')
        with sqlite3.connect(DATABASE.as_uri()+'?mode=ro',uri=True) as db:
            if db.execute('pragma quick_check').fetchone()!=('ok',):
                raise RuntimeError('Database integrity check failed')
            db.execute('SELECT id,tz,tasks FROM users LIMIT 0')
    TOKEN=os.getenv('BOT_TOKEN') or (ROOT/'bot_token.txt').read_text(encoding='utf-8-sig').strip().strip('"\'')
    service=launch_login(TOKEN)
    try:
        run_bot(service)
    finally:
        if service and service.poll() is None:
            service.terminate()
            service.wait()

def run_bot(service):
    global last_poll
    db=connect(DATABASE)
    menu_ready=False
    print('Bot running. Send /start in Telegram. Ctrl+C to stop.')
    offset=None
    while True:
        try:
            if service and service.poll() is not None:
                if os.getenv('RAILWAY_SERVICE_ID'):
                    raise SystemExit('Login service stopped')
                print('Login server stopped. Check port 8788 and dependencies.')
                service=None
            if cloud_mode and not menu_ready:
                try:
                    api('setChatMenuButton',menu_button=dict(type='web_app',text='Planner',web_app=dict(url=URL)))
                except Exception:
                    print('Menu unavailable. Use /start for an inline button.')
                menu_ready=True
            updates=api('getUpdates',offset=offset or 0,timeout=8,allowed_updates=['message'])
            last_poll=time.monotonic()
            for u in updates:
                try: handle(db,u.get('message',{}))
                except urllib.error.HTTPError as e:
                    if e.code not in (400,403): raise
                    print('Reply failed',e.code)
                offset=u['update_id']+1
        except urllib.error.HTTPError as e:
            print('Telegram HTTP',e.code,'401 = check token, 409 = check other bot copies')
            time.sleep(5)
        except Exception as e:
            print('Connection or database issue:',type(e).__name__)
            time.sleep(5)
        if cloud_mode:
            languages.update(db.execute('SELECT uid,lang FROM locale'))
        reminders(db,datetime.now(timezone.utc))

if __name__=='__main__':
    try: main()
    except KeyboardInterrupt: pass
