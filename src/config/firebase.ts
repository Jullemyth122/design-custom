// // Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai"; // Add this import

// // TODO: Add SDKs for Firebase products that you want to use
// // https://firebase.google.com/docs/web/setup#available-libraries

// // Your web app's Firebase configuration
// // For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyCDG99lij9amsUraB2NWauuEjcBJLncGY0",
    authDomain: "ai-works-f3772.firebaseapp.com",
    projectId: "ai-works-f3772",
    storageBucket: "ai-works-f3772.firebasestorage.app",
    messagingSenderId: "587384097839",
    appId: "1:587384097839:web:029da163f9801424214ada",
    measurementId: "G-6VZKF2J1EF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

const ai = getAI(app, { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" }); // Export this for OCR use

export { app, model }; // Add 'model' to exports

