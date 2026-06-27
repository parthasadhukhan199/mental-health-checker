import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Load env variables
load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "mental_wellness")

# Initialize Motor Client
client = AsyncIOMotorClient(MONGODB_URI)
db = client[DB_NAME]

def get_db():
    return db

# Collections helper
def get_collection(name: str):
    return db[name]
