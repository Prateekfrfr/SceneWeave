import { admin, db, FieldValue } from "../config/firebase.js";

const firebaseAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const token = authHeader.slice("Bearer ".length).trim();
    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(token);
    } catch (error) {
      console.error("Token Verification Error Details:", error);
      return res.status(401).json({ error: "Unauthorized: Invalid token", details: error.message });
    }

    try {
      const userRef = db.collection("users").doc(decodedToken.uid);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        const bootstrap = {
          uid: decodedToken.uid,
          email: decodedToken.email || null,
          name: decodedToken.name || decodedToken.email || "User",
          photoURL: decodedToken.picture || null,
          role: "writer",
          createdAt: FieldValue.serverTimestamp(),
        };
        await userRef.set(bootstrap, { merge: true });
      }

      const freshSnap = await userRef.get();

      req.firebaseUser = decodedToken;
      req.user = freshSnap.data();
      next();
    } catch (error) {
      console.error("Firestore User Error:", error.message);
      return res.status(500).json({ error: "Internal Server Error during user lookup" });
    }
  } catch (error) {
    console.error("Unexpected Auth Error:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export { firebaseAuth };