
import os
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

url: str = os.environ.get("SUPABASE_URL")
key: str = os.environ.get("SUPABASE_KEY")

if not url or not key:
    print("Error: Missing SUPABASE_URL or SUPABASE_KEY")
    exit(1)

try:
    supabase: Client = create_client(url, key)
    # Simple query to check connection - listing buckets is usually a safe read operation
    # or just checking if client initializes without error.
    # We will try to get the user (which will fail if no auth, but proves connection)
    # or just print success if client created.
    print(f"Successfully initialized Supabase client for URL: {url}")
    
    # Optional: Try a lightweight call if possible, e.g. health check equivalent
    # response = supabase.table("non_existent_table").select("*").limit(1).execute()
    # print("Connection verified with query execution (expected error for non-existent table but connection ok)")

except Exception as e:
    print(f"Failed to connect to Supabase: {e}")
