
import { storage } from './server/storage';

async function testStorage() {
    console.log('Testing createItineraryPort with invalid UUID...');
    try {
        const result = await storage.createItineraryPort({
            itineraryId: "Invalid-UUID-String",
            destinationId: "Rome",
            dayNumber: 1,
            isSeaDay: false,
            activities: [],
            userPhotos: [],
            arrivalTime: null,
            departureTime: null
        });
        console.log('Success:', result);
    } catch (error) {
        console.error('Expected Error caught:', error);
    }
}

testStorage();
