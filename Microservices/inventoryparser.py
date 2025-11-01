import csv
import io
import json
import sys
import time
import re

def process_and_output_inventory(csv_data_string: str, sync_timestamp: int):
    # Use io.StringIO to treat the string data as a file
    try:
        csvfile = io.StringIO(csv_data_string)
        # Assumes the first line contains headers (DictReader requires this)
        reader = csv.DictReader(csvfile)
    except Exception as e:
        # Catch unexpected I/O or reading errors
        return False, json.dumps({"error": f"Failed to read CSV data: {e}"})

    clean_inventory_items = []
    
    for row in reader:
        try:
            # 1. Identify the core fields based on the ItemList.csv headers
            # Note: We use .get() here for safety, though KeyError is caught below.
            plu_code = str(row.get('ItemSKU', '')).strip()
            item_name = str(row.get('ItemName', '')).strip()
            price_str = str(row.get('ItemPrice', '')).strip()
            size_name = str(row.get('SizeName', '')).strip()
            
            # 2. Data Cleaning and Type Conversion
            
            # Remove non-numeric characters (like '$' or spaces) from price string
            cleaned_price_str = re.sub(r'[^\d\.]', '', price_str)
            try:
                # Ensure price is a float
                item_price = float(cleaned_price_str)
            except ValueError:
                item_price = 0.0 # Default to 0 if price is invalid or blank
                
            if not plu_code:
                # Skip items without a PLU (essential for MongoDB unique index and matching)
                continue

            # 3. Create the Normalized Document Structure
            inventory_doc = {
                # This field is the unique identifier for MongoDB upsert
                'plu_code': plu_code,             
                # This field is used for fuzzy matching against invoices
                'pos_item_name': item_name,       
                'unit_price': item_price,
                'package_size': size_name if size_name else None,
                'last_synced': sync_timestamp,    # Timestamp from Node.js
            }
            
            clean_inventory_items.append(inventory_doc)

        except KeyError as e:
            # Handles cases where the client's file has different column names
            return False, json.dumps({"error": f"Missing expected column in CSV: {e}. The file headers must match: ItemSKU, ItemName, ItemPrice."})
        except Exception as e:
            # Handles any other unexpected error during item processing
            return False, json.dumps({"error": f"An unexpected error occurred during item processing: {e}"})

    # Return the final array of clean items as a JSON string
    return True, json.dumps(clean_inventory_items)

if __name__ == '__main__':
    # Expecting two arguments from the Node.js process:
    # 1. The CSV data string (sys.argv[1])
    # 2. A current timestamp in milliseconds (sys.argv[2])
    
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No CSV data provided or insufficient arguments."}))
        sys.exit(1)
        
    # csv_data = sys.argv[1]
    csv_data = sys.stdin.read()

    
    # Safely get the timestamp, or default to current time if missing/invalid
    try:
        sync_time = int(sys.argv[2])
    except:
        sync_time = int(time.time() * 1000)

    # Call the core processing function
    success, result = process_and_output_inventory(csv_data, sync_time)
    
    # Print the result (either JSON array or JSON error object) to stdout
    print(result)

    # Exit with a non-zero code to signal an error to the Node.js parent process
    if not success:
        sys.exit(1)
