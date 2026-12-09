import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import path from "node:path";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { ObjectId } = require("mongodb");

const srcRoot = path.resolve(process.cwd(), "src");

const mongoClientHref = pathToFileURL(
  path.join(srcRoot, "lib", "mongodb-client.ts")
).href;
const authHref = pathToFileURL(path.join(srcRoot, "auth.ts")).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return {
        shortCircuit: true,
        url: "data:text/javascript,export default {};",
      };
    }

    if (specifier === "@/auth") {
      return nextResolve(authHref, context);
    }

    if (specifier === "@/lib/mongodb-client") {
      return nextResolve(mongoClientHref, context);
    }

    if (specifier.startsWith("@/")) {
      const relative = specifier.slice(2);
      const candidates = [
        path.join(srcRoot, `${relative}.ts`),
        path.join(srcRoot, `${relative}.tsx`),
        path.join(srcRoot, relative, "index.ts"),
      ];
      for (const candidate of candidates) {
        try {
          return nextResolve(pathToFileURL(candidate).href, context);
        } catch {
          // Try next extension
        }
      }
    }

    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith(pathToFileURL(srcRoot).href)
    ) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
      const baseTarget = path.resolve(parentDir, specifier);
      const candidates = [baseTarget, `${baseTarget}.ts`, `${baseTarget}.tsx`];
      for (const candidate of candidates) {
        try {
          return nextResolve(pathToFileURL(candidate).href, context);
        } catch {
          // Try next extension
        }
      }
    }

    return nextResolve(specifier, context);
  },
});

const userAId = new ObjectId();
const userBId = new ObjectId();

const usersStore = [
  { _id: userAId, name: "User A", email: "usera@example.com", image: null },
  { _id: userBId, name: "User B", email: "userb@example.com", image: null },
];

const tripsStore = [];
let currentSession = null;

function matchesFilter(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    const docVal = doc[key];
    if (docVal instanceof ObjectId && value instanceof ObjectId) {
      return docVal.equals(value);
    }
    if (
      typeof value === "object" &&
      value !== null &&
      "$regex" in value &&
      typeof docVal === "string"
    ) {
      const flags = typeof value.$options === "string" ? value.$options : "";
      return new RegExp(value.$regex, flags).test(docVal);
    }
    return docVal === value;
  });
}

function projectDoc(doc, projection) {
  if (!projection) return { ...doc };
  const result = {};
  for (const key of Object.keys(projection)) {
    if (!projection[key]) continue;
    if (key === "itinerary.tripOverview" && doc.itinerary?.tripOverview) {
      result.itinerary = { tripOverview: doc.itinerary.tripOverview };
    } else if (key in doc) {
      result[key] = doc[key];
    }
  }
  return result;
}

const mockClient = {
  db(name) {
    assert.equal(name, "tripwise");
    return {
      collection(collectionName) {
        const store = collectionName === "users" ? usersStore : tripsStore;
        return {
          async createIndex() {
            return "idx";
          },
          async findOne(filter, options) {
            const match = store.find((doc) => matchesFilter(doc, filter));
            if (!match) return null;
            return projectDoc(match, options?.projection);
          },
          async insertOne(doc) {
            const _id = new ObjectId();
            store.push({ ...doc, _id });
            return { insertedId: _id };
          },
          find(filter, options) {
            let results = store
              .filter((doc) => matchesFilter(doc, filter))
              .map((doc) => projectDoc(doc, options?.projection));
            return {
              sort(sortSpec) {
                if (sortSpec.createdAt === -1) {
                  results = results.sort(
                    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
                  );
                }
                return this;
              },
              limit(n) {
                results = results.slice(0, n);
                return this;
              },
              async toArray() {
                return results;
              },
            };
          },
          async countDocuments(filter) {
            return store.filter((doc) => matchesFilter(doc, filter)).length;
          },
          async updateOne(filter, update) {
            const match = store.find((doc) => matchesFilter(doc, filter));
            if (!match) return { matchedCount: 0, modifiedCount: 0 };
            if (update?.$set) Object.assign(match, update.$set);
            return { matchedCount: 1, modifiedCount: 1 };
          },
          async findOneAndUpdate(filter, update) {
            const match = store.find((doc) => matchesFilter(doc, filter));
            if (!match) return null;
            if (update?.$set) Object.assign(match, update.$set);
            return { ...match };
          },
          async deleteOne(filter) {
            const index = store.findIndex((doc) => matchesFilter(doc, filter));
            if (index === -1) return { deletedCount: 0 };
            store.splice(index, 1);
            return { deletedCount: 1 };
          },
        };
      },
    };
  },
};

mock.module(authHref, {
  namedExports: {
    auth: async () => currentSession,
  },
});

mock.module(mongoClientHref, {
  defaultExport: async () => mockClient,
});

const tripsCollectionRoute = await import("../src/app/api/trips/route.ts");
const tripItemRoute = await import("../src/app/api/trips/[id]/route.ts");
const profileRoute = await import("../src/app/api/profile/route.ts");

function makeItinerary(destination = "Manali, India") {
  return {
    tripOverview: {
      destination,
      startDate: "2027-03-01",
      endDate: "2027-03-02",
      duration: 2,
      travelers: 2,
      travelStyle: "Adventure",
      totalEstimatedBudget: 14000,
      requestedBudget: 15000,
      currency: "INR",
      description: "Mountain getaway with scenic viewpoints and cafes.",
      budgetAssessment: "within_budget",
      budgetExplanation: "Estimated cost fits within your budget.",
    },
    budgetBreakdown: {
      accommodation: 5000,
      food: 3000,
      transportation: 2500,
      activities: 2000,
      shopping: 750,
      other: 750,
      total: 14000,
    },
    days: [
      {
        dayNumber: 1,
        date: "2027-03-01",
        title: "Old Manali & Hadimba Temple",
        morning: [
          {
            time: "09:00 AM",
            title: "Hadimba Devi Temple",
            description: "Walk through cedar forests to the historic wooden temple.",
            estimatedMinutes: 90,
            estimatedCost: 200,
            attractions: ["Hadimba Temple"],
            transportation: "Local auto-rickshaw",
          },
        ],
        afternoon: [
          {
            time: "01:30 PM",
            title: "Old Manali Riverside Walk",
            description: "Explore artisan shops and riverside trails.",
            estimatedMinutes: 120,
            estimatedCost: 500,
            attractions: ["Old Manali"],
            transportation: "On foot",
          },
        ],
        evening: [
          {
            time: "06:00 PM",
            title: "Mall Road Stroll",
            description: "Enjoy evening snacks and local markets.",
            estimatedMinutes: 90,
            estimatedCost: 600,
            attractions: ["Mall Road"],
            transportation: "On foot",
          },
        ],
        restaurants: [
          {
            name: "Cafe 1947",
            cuisine: "Cafe & Continental",
            suggestion: "Great riverside seating for evening coffee.",
          },
        ],
        travelTips: ["Carry a warm jacket for chilly evenings."],
      },
      {
        dayNumber: 2,
        date: "2027-03-02",
        title: "Solang Valley Views",
        morning: [
          {
            time: "08:30 AM",
            title: "Solang Valley Excursion",
            description: "Take in alpine valley views and gentle trails.",
            estimatedMinutes: 180,
            estimatedCost: 1500,
            attractions: ["Solang Valley"],
            transportation: "Private cab",
          },
        ],
        afternoon: [
          {
            time: "02:00 PM",
            title: "Vashisht Village Hot Springs",
            description: "Visit the stone temple and hillside lanes.",
            estimatedMinutes: 90,
            estimatedCost: 300,
            attractions: ["Vashisht Temple"],
            transportation: "Shared cab",
          },
        ],
        evening: [
          {
            time: "06:30 PM",
            title: "Dinner in Old Manali",
            description: "Relax with a warm meal before departure.",
            estimatedMinutes: 90,
            estimatedCost: 800,
            attractions: ["Manu Temple Road"],
            transportation: "On foot",
          },
        ],
        restaurants: [
          {
            name: "Johnson's Cafe",
            cuisine: "Himachali & Grill",
            suggestion: "Known for fresh trout dishes.",
          },
        ],
        travelTips: ["Leave early for Solang Valley to avoid road traffic."],
      },
    ],
    travelRecommendations: {
      famousAttractions: ["Hadimba Temple and Solang Valley"],
      localExperiences: ["Riverside walk in Old Manali"],
      foodRecommendations: ["Siddu and local Himachali trout"],
      culturalExperiences: ["Visit traditional wooden architecture at Vashisht"],
      budgetSavingTips: ["Use shared local cabs between town points"],
      safetyTips: ["Check mountain road weather before early morning drives"],
    },
  };
}

test("rejects all unauthenticated requests with 401", async () => {
  currentSession = null;

  const resList = await tripsCollectionRoute.GET(
    new Request("http://localhost/api/trips")
  );
  assert.equal(resList.status, 401);

  const resProfile = await profileRoute.GET();
  assert.equal(resProfile.status, 401);

  const resProfilePatch = await profileRoute.PATCH(
    new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Hacker" }),
    })
  );
  assert.equal(resProfilePatch.status, 401);

  const resSave = await tripsCollectionRoute.POST(
    new Request("http://localhost/api/trips", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itinerary: makeItinerary() }),
    })
  );
  assert.equal(resSave.status, 401);

  const validId = new ObjectId().toString();
  const resGet = await tripItemRoute.GET(
    new Request(`http://localhost/api/trips/${validId}`),
    { params: Promise.resolve({ id: validId }) }
  );
  assert.equal(resGet.status, 401);

  const resDelete = await tripItemRoute.DELETE(
    new Request(`http://localhost/api/trips/${validId}`, { method: "DELETE" }),
    { params: Promise.resolve({ id: validId }) }
  );
  assert.equal(resDelete.status, 401);
});

test("enforces user ownership, ignores spoofed userId, and blocks IDOR", async () => {
  currentSession = {
    user: { id: userAId.toString(), email: "usera@example.com", name: "User A" },
  };

  // Save trip while attempting to spoof userId to userBId
  const saveRes = await tripsCollectionRoute.POST(
    new Request("http://localhost/api/trips", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: userBId.toString(),
        itinerary: makeItinerary("Manali, India"),
      }),
    })
  );
  assert.equal(saveRes.status, 201);
  const saveJson = await saveRes.json();
  assert.equal(saveJson.success, true);
  const tripId = saveJson.trip.id;

  // Verify User A owns it in DB
  assert.equal(tripsStore.length, 1);
  assert.equal(tripsStore[0].userId.equals(userAId), true);

  // Switch to User B
  currentSession = {
    user: { id: userBId.toString(), email: "userb@example.com", name: "User B" },
  };

  const listBRes = await tripsCollectionRoute.GET(
    new Request("http://localhost/api/trips")
  );
  assert.equal(listBRes.status, 200);
  const listBJson = await listBRes.json();
  assert.equal(listBJson.trips.length, 0);

  const patchBRes = await tripItemRoute.PATCH(
    new Request(`http://localhost/api/trips/${tripId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ specialRequests: "Unauthorized edit" }),
    }),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(patchBRes.status, 404);

  const getBRes = await tripItemRoute.GET(
    new Request(`http://localhost/api/trips/${tripId}`),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(getBRes.status, 404);

  const deleteBRes = await tripItemRoute.DELETE(
    new Request(`http://localhost/api/trips/${tripId}`, { method: "DELETE" }),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(deleteBRes.status, 404);
  assert.equal(tripsStore.length, 1);

  // Switch back to User A and verify invalid ID -> 400, valid GET -> 200, DELETE -> 200
  currentSession = {
    user: { id: userAId.toString(), email: "usera@example.com", name: "User A" },
  };

  const invalidRes = await tripItemRoute.GET(
    new Request("http://localhost/api/trips/not-valid"),
    { params: Promise.resolve({ id: "not-valid" }) }
  );
  assert.equal(invalidRes.status, 400);

  const getARes = await tripItemRoute.GET(
    new Request(`http://localhost/api/trips/${tripId}`),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(getARes.status, 200);
  const getAJson = await getARes.json();
  assert.equal(getAJson.trip.destination, "Manali, India");

  const deleteARes = await tripItemRoute.DELETE(
    new Request(`http://localhost/api/trips/${tripId}`, { method: "DELETE" }),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(deleteARes.status, 200);
  assert.equal(tripsStore.length, 0);

  const afterDeleteRes = await tripItemRoute.GET(
    new Request(`http://localhost/api/trips/${tripId}`),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(afterDeleteRes.status, 404);
});

test("supports profile stats, profile name updates, trip search/filter, and PATCH updates", async () => {
  currentSession = {
    user: { id: userAId.toString(), email: "usera@example.com", name: "User A" },
  };

  const saveRes = await tripsCollectionRoute.POST(
    new Request("http://localhost/api/trips", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        interests: "mountains, riverside cafes",
        dietaryPreferences: "vegetarian",
        specialRequests: "Window seat",
        itinerary: makeItinerary("Manali, India"),
      }),
    })
  );
  assert.equal(saveRes.status, 201);
  const savedJson = await saveRes.json();
  const tripId = savedJson.trip.id;
  assert.deepEqual(savedJson.trip.interests, [
    "mountains",
    "riverside cafes",
  ]);

  const searchHit = await tripsCollectionRoute.GET(
    new Request("http://localhost/api/trips?search=manali&status=upcoming&sort=newest")
  );
  assert.equal(searchHit.status, 200);
  const searchHitJson = await searchHit.json();
  assert.equal(searchHitJson.trips.length, 1);

  const searchMiss = await tripsCollectionRoute.GET(
    new Request("http://localhost/api/trips?search=tokyo")
  );
  assert.equal(searchMiss.status, 200);
  const searchMissJson = await searchMiss.json();
  assert.equal(searchMissJson.trips.length, 0);

  const patchTripRes = await tripItemRoute.PATCH(
    new Request(`http://localhost/api/trips/${tripId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ specialRequests: "Early check-in" }),
    }),
    { params: Promise.resolve({ id: tripId }) }
  );
  assert.equal(patchTripRes.status, 200);
  const patchTripJson = await patchTripRes.json();
  assert.equal(patchTripJson.trip.specialRequests, "Early check-in");

  const profilePatchInvalid = await profileRoute.PATCH(
    new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "A" }),
    })
  );
  assert.equal(profilePatchInvalid.status, 400);

  const profilePatchValid = await profileRoute.PATCH(
    new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Aarav Traveler" }),
    })
  );
  assert.equal(profilePatchValid.status, 200);

  const profileGet = await profileRoute.GET();
  assert.equal(profileGet.status, 200);
  const profileJson = await profileGet.json();
  assert.equal(profileJson.profile.name, "Aarav Traveler");
  assert.equal(profileJson.stats.totalTrips, 1);
  assert.equal(profileJson.stats.upcomingTrips, 1);
  assert.deepEqual(profileJson.stats.recentDestinations, ["Manali, India"]);

  await tripItemRoute.DELETE(
    new Request(`http://localhost/api/trips/${tripId}`, { method: "DELETE" }),
    { params: Promise.resolve({ id: tripId }) }
  );
});
