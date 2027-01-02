import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const firebaseConfig = {
  apiKey: "AIzaSyCpH2AFgmU1tpv4kYOamvyDu8Dk5HUkeio",
  authDomain: "imsa-official-web.firebaseapp.com",
  projectId: "imsa-official-web",
  storageBucket: "imsa-official-web.firebasestorage.app",
  messagingSenderId: "143130697662",
  appId: "1:143130697662:web:47edf3e63922e23f7ea3ef"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const provider = new GoogleAuthProvider();
