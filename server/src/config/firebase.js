import admin from 'firebase-admin';
import fs from 'node:fs';
import path from 'node:path';

const initializeFirebase = () => {
  if (admin.apps.length) {
    return admin;
  }

  const {
    FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY,
    FIREBASE_STORAGE_BUCKET,
    FIREBASE_SERVICE_ACCOUNT_JSON,
    GOOGLE_APPLICATION_CREDENTIALS,
  } = process.env;

  let serviceAccount = null;

  if (FIREBASE_SERVICE_ACCOUNT_JSON) {
    serviceAccount = JSON.parse(FIREBASE_SERVICE_ACCOUNT_JSON);
  } else if (GOOGLE_APPLICATION_CREDENTIALS) {
    const credentialsPath = path.isAbsolute(GOOGLE_APPLICATION_CREDENTIALS)
      ? GOOGLE_APPLICATION_CREDENTIALS
      : path.join(process.cwd(), GOOGLE_APPLICATION_CREDENTIALS);
    const fileContents = fs.readFileSync(credentialsPath, 'utf-8');
    serviceAccount = JSON.parse(fileContents);
  } else if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    serviceAccount = {
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }

  if (!serviceAccount) {
    throw new Error('Missing Firebase Admin credentials in environment variables');
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: FIREBASE_STORAGE_BUCKET || undefined,
  });

  return admin;
};

const adminApp = initializeFirebase();
const db = adminApp.firestore();
const { FieldValue } = admin.firestore;

export { initializeFirebase, admin, db, FieldValue };
export default admin;