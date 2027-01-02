// REUSE-CHECKED: uploadBytes|firebase/storage|putObject -> the site stored no files; photos are part of the build.

/* ============================================================================
   Where customers' 3D files are kept. The ONLY file that knows it is Firebase
   Storage: to move to another store, write these four functions again.

   Import it DYNAMICALLY only, like lib/firebase.ts. Who may read or write is
   decided by storage.rules, never here.
   ========================================================================= */

import { deleteObject, getBlob, ref, uploadBytesResumable } from 'firebase/storage'
import { getFiles } from '@/lib/firebase'

function at(path: string) {
  const files = getFiles()
  if (!files) throw new Error('File storage is not connected right now. Please message us on WhatsApp.')
  return ref(files, path)
}

/** Sends one file. Short breaks in the internet are bridged by the library itself. */
export function putFile(path: string, file: Blob, onBytes: (sent: number) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Stopped', 'AbortError'))
    // Always "plain bytes": a file can never open as a web page from our storage.
    const task = uploadBytesResumable(at(path), file, { contentType: 'application/octet-stream' })
    const stop = () => task.cancel()
    signal.addEventListener('abort', stop)
    const end = () => signal.removeEventListener('abort', stop)
    task.on(
      'state_changed',
      (s) => onBytes(s.bytesTransferred),
      (e) => {
        end()
        reject(signal.aborted ? new DOMException('Stopped', 'AbortError') : new Error(e.code === 'storage/unauthorized' ? 'The file was refused. Please message us on WhatsApp.' : 'The upload stopped. Check your internet and press the button again.'))
      },
      () => {
        end()
        resolve()
      },
    )
  })
}

/** The file, or null when it has been deleted. */
export async function getFile(path: string): Promise<Blob | null> {
  try {
    return await getBlob(at(path))
  } catch (e) {
    if ((e as { code?: string }).code === 'storage/object-not-found') return null
    throw e
  }
}

/** Admin only. Already gone is fine. */
export async function removeFile(path: string): Promise<void> {
  try {
    await deleteObject(at(path))
  } catch (e) {
    if ((e as { code?: string }).code !== 'storage/object-not-found') throw e
  }
}
