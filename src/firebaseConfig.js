// Firebase web app configuration for project "taal-turntable".
// This config only identifies your project; security is enforced by firestore.rules.

export const firebaseConfig = {
  apiKey: 'AIzaSyC_Bt3KNJJLy5KZidxJUZlxpFNSKmMjpkU',
  authDomain: 'taal-turntable.firebaseapp.com',
  projectId: 'taal-turntable',
  storageBucket: 'taal-turntable.firebasestorage.app',
  messagingSenderId: '251262739080',
  appId: '1:251262739080:web:bafd8e330780b7f58cb53d',
  measurementId: 'G-0RM440WK84',
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      !firebaseConfig.apiKey.startsWith('YOUR_') &&
      !firebaseConfig.projectId.startsWith('YOUR_')
  );
}
