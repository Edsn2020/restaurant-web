import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyBomtDe_yq8h0FcubeasxupAvnHkdnt_v0',
  authDomain: 'restaurantapp-edson26.firebaseapp.com',
  projectId: 'restaurantapp-edson26',
  storageBucket: 'restaurantapp-edson26.firebasestorage.app',
  messagingSenderId: '767404829860',
  appId: '1:767404829860:web:c19b599145f09d3109ca31',
}

const app = initializeApp(firebaseConfig)

const auth = getAuth(app)

const provider = new GoogleAuthProvider()

provider.setCustomParameters({
  prompt: 'select_account',
})

export { auth, provider, signInWithPopup }
