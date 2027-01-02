import { initializeApp, getApps } from 'firebase/app'
import type { FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import type { Auth } from 'firebase/auth'
import { connectStorageEmulator, getStorage } from 'firebase/storage'
import type { FirebaseStorage } from 'firebase/storage'
import { firebaseConfig, isFirebaseConfigured } from '@/lib/firebase.config'

/**
 * Firebase SDK initialisation.
 *
 * Import this module DYNAMICALLY only — a static import anywhere pulls the
 * whole SDK into the initial bundle. To ask whether Firebase is configured,
 * import `lib/firebase.config` instead, which carries no SDK code.
 *
 * Every accessor can return `null`. That is deliberate: the site must work
 * before Firebase exists, on a fork with no credentials, and in CI.
 */

let app: FirebaseApp | null = null

function getApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
    // Local test database: `npm run dev` with VITE_USE_EMULATORS=1 talks to the
    // emulators on this computer and never to the real one. Wired here, before
    // anything is used, so every page agrees. A built site ignores the switch.
    if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === '1') {
      connectAuthEmulator(getAuth(app), 'http://127.0.0.1:9099', { disableWarnings: true })
      connectFirestoreEmulator(getFirestore(app), '127.0.0.1', 8791)
      connectStorageEmulator(getStorage(app), '127.0.0.1', 9199)
    }
  }
  return app
}

export function getDb(): Firestore | null {
  const a = getApp()
  return a ? getFirestore(a) : null
}

export function getFirebaseAuth(): Auth | null {
  const a = getApp()
  return a ? getAuth(a) : null
}

/** Customers' 3D files (lib/print/files.ts). */
export function getFiles(): FirebaseStorage | null {
  const a = getApp()
  return a && firebaseConfig.storageBucket ? getStorage(a) : null
}
