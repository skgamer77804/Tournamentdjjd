const express = require("express");
const admin = require("firebase-admin");

const app = express();

app.use(express.json());

// Firebase Service Account From Render ENV
const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT
);

// Firebase Init
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Webhook Route
app.post("/webhook", async (req, res) => {

    try {

        const data = req.body;

        console.log("Webhook Data:", data);

        // Payment Success Check
        if (data.status === "SUCCESS") {

            const uid = data.uid;
            const amount = Number(data.amount);
            const txnId = data.txnId;

            // Duplicate Transaction Check
            const txnRef = db.collection("transactions").doc(txnId);

            const txnDoc = await txnRef.get();

            if (txnDoc.exists) {

                return res.status(200).send("Already Added");
            }

            // ₹1 = 10 Coins
            const coins = amount * 10;

            // Coins Add
            await db.collection("users").doc(uid).update({

                coins: admin.firestore.FieldValue.increment(coins)

            });

            // Save Transaction
            await txnRef.set({

                uid,
                amount,
                coins,
                txnId,
                createdAt: Date.now()

            });

            console.log("Coins Added Successfully");
        }

        res.status(200).send("OK");

    } catch (err) {

        console.log(err);

        res.status(500).send("Error");
    }
});

// Home Route
app.get("/", (req, res) => {

    res.send("Webhook Running Successfully");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(`Server Running On Port ${PORT}`);
});