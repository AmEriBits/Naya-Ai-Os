const functions = require("firebase-functions/v1");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

initializeApp();

exports.setSupabaseAuthenticatedRole = functions.auth
  .user()
  .onCreate(async (user) => {
    const existingClaims = user.customClaims ?? {};
    if (existingClaims.role === "authenticated") return null;

    await getAuth().setCustomUserClaims(user.uid, {
      ...existingClaims,
      role: "authenticated",
    });
    return null;
  });
