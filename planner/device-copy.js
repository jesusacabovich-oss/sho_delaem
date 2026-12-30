// Optional on-device history. The non-exportable key belongs to this browser.
// Only a logged-in owner can turn the feature on or retrieve a snapshot in the UI.
import { personalCopy } from './rights.js?v=rights11'
const day = 86400000
let opening
function openStore() {
  return (opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('planner.history.v1', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('keys')
      request.result.createObjectStore('copies')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  }))
}

async function transaction(owner, change) {
  const db = await openStore()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['keys', 'copies'], 'readwrite')
    const keys = tx.objectStore('keys'),
      copies = tx.objectStore('copies')
    const keyRequest = keys.get(owner),
      listRequest = copies.get(owner)
    let result
    tx.onabort = () => reject(tx.error || Error('history'))
    tx.oncomplete = () => resolve(result)
    listRequest.onsuccess = () => {
      try {
        const list = (listRequest.result || []).filter((x) => Date.now() - x.time < 7 * day)
        result = change({ key: keyRequest.result, list, keys, copies })
        if (listRequest.result && list.length !== listRequest.result.length && !result.changed)
          copies.put(list, owner)
      } catch {
        tx.abort()
      }
    }
  })
}
export async function enableHistory(owner) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  await transaction(owner, ({ keys, key: exists }) => {
    if (!exists) keys.add(key, owner)
    return {}
  })
}
export function disableHistory(owner) {
  return transaction(owner, ({ keys, copies }) => {
    keys.delete(owner)
    copies.delete(owner)
    return { changed: true }
  })
}
const bytes = (value) => new TextEncoder().encode(value)
const params = (owner, row) => ({
  name: 'AES-GCM',
  iv: row.iv,
  additionalData: bytes(JSON.stringify([owner, row.time, row.rev])),
})
export async function history(owner, rev, data) {
  const { key, list } = await transaction(owner, ({ key, list }) => ({ key, list }))
  if (!key) return null
  const time = Date.now()
  if (
    !data ||
    !rev ||
    (list.length && (list[0].rev >= rev || Math.floor(time / day) === Math.floor(list[0].time / day)))
  )
    return list
  const row = { time, rev, iv: crypto.getRandomValues(new Uint8Array(12)) }
  row.body = await crypto.subtle.encrypt(params(owner, row), key, bytes(JSON.stringify(personalCopy(data))))
  return (
    await transaction(owner, ({ key: current, list, copies }) => {
      if (!current) return { list: null }
      if (!list.length || (list[0].rev < rev && Math.floor(time / day) > Math.floor(list[0].time / day))) {
        list.unshift(row)
        copies.put(list, owner)
        return { changed: true, list }
      }
      return { list }
    })
  ).list
}
export async function readHistory(owner, time) {
  const { key, row } = await transaction(owner, ({ key, list }) => ({
    key,
    row: list.find((x) => x.time === time),
  }))
  if (!key || !row) throw Error('missing')
  const plain = await crypto.subtle.decrypt(params(owner, row), key, row.body)
  return JSON.parse(new TextDecoder().decode(plain))
}
