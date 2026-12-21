"""Receive a verified Telegram identity and task batch from the local login server."""
import json
import sys
from botg import DATABASE, apply, connect, messages


def store(path, uid, batch):
    if type(uid) is not int or not 0 < uid < 2**53:
        raise ValueError()
    db = connect(path)
    try:
        # Negative IDs keep web requests separate from Telegram message IDs.
        mid = batch['requestId']
        if type(mid) is not int or not 0 < mid < 2**53:
            raise ValueError()
        apply(db, uid, -mid, batch)
        if batch.get('lang') in messages:
            with db:
                db.execute('INSERT OR REPLACE INTO locale VALUES (?,?)', (uid, batch['lang']))
    finally:
        db.close()


if __name__ == '__main__':
    data = json.loads(sys.stdin.buffer.read())
    store(DATABASE, data['uid'], data['batch'])
