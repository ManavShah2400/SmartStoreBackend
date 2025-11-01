import boto3
import os
import json
import time
import uuid
import re
import sys
from bson import ObjectId
from dotenv import load_dotenv
from botocore.exceptions import ClientError
from io import BytesIO

load_dotenv()

AWS_REGION = os.getenv('AWS_REGION', 'us-east-1')
AWS_ACCESS_KEY_ID = os.getenv('AWS_ACCESS_KEY_ID')
AWS_SECRET_ACCESS_KEY = os.getenv('AWS_SECRET_ACCESS_KEY')
S3_BUCKET_NAME = os.getenv('S3_BUCKET_NAME')

textract_client = boto3.client(
    "textract",
    region_name=AWS_REGION,
    aws_access_key_id=AWS_ACCESS_KEY_ID,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY
)
s3_client = boto3.client(
    "s3",
    region_name=AWS_REGION,
    aws_access_key_id=AWS_ACCESS_KEY_ID,
    aws_secret_access_key=AWS_SECRET_ACCESS_KEY
)


def poll_expense_job(job_id, max_wait_seconds=60):
    start_time = time.time()
    while time.time() - start_time < max_wait_seconds:
        response = textract_client.get_expense_analysis(JobId=job_id)
        if response['JobStatus'] in ['SUCCEEDED', 'FAILED']:
            return response
        time.sleep(3)
    raise TimeoutError("Textract job timed out.")

def parse_expense_response(expense_response):
    invoices = expense_response.get('ExpenseDocuments', [])
    if not invoices:
        return {"invoice_items": []}

    doc = invoices[0]
    line_items = []

    # Expanded label and type mapping to capture both unit and case prices distinctly
    ITEM_FIELD_MAPPING = {
        'ITEM': 'Item Name',
        'DESCRIPTION': 'Item Name',
        'PRODUCT DESCRIPTION': 'Item Name',
        'DETAILS': 'Item Name',
        'UNIT PRICE': 'Unit Price',
        'Unit Price': 'Unit Price',
        'U/PRICE': 'Unit Price',
        'PRICE EACH': 'Unit Price',
        'CASE PRICE': 'Case Price',
        'CASE_PRICE': 'Case Price',
        'PRICE/CASE': 'Case Price',
        'PRODUCT_CODE': 'Vendor Item Id',
        'ITEM_ID': 'Vendor Item Id',
        'ITEM ID': 'Vendor Item Id',
        'CODE': 'Vendor Item Id',
        'SKU': 'Vendor Item Id',
        'VENDOR_CODE': 'Vendor Item Id',
    }

    def normalize_label(label_text):
        """Normalize label text by stripping, uppercasing, and cleaning newlines."""
        return label_text.replace("\n", " ").strip().upper()

    def extract_field_type(field):
        """Return a reliable field type, falling back to label text if Textract uses OTHER."""
        field_type = field.get("Type", {}).get("Text", "").strip().upper()
        label = normalize_label(field.get("LabelDetection", {}).get("Text", ""))
        if field_type == "OTHER" and label:
            field_type = label
        return field_type

    for item_group in doc.get('LineItemGroups', []):
        for line_item in item_group.get('LineItems', []):
            extracted_item = {
                "Vendor Item Id": "",
                "Item Name": "",
                "Unit Price": "",
                "Case Price": "",
                "Quantity": "",
                "Markup": ""
            }
            temp_item_name = ""

            for field in line_item.get('LineItemExpenseFields', []):
                field_type = field.get('Type', {}).get('Text', '').strip().upper()
                field_label = field.get('LabelDetection', {}).get('Text', '')
                field_text = field.get('ValueDetection', {}).get('Text', '').strip()

                if not field_text:
                    continue

                # output_key = ITEM_FIELD_MAPPING.get(field_type)
                label_clean = field_label.replace('\n', ' ').strip().upper()
                
                if "CASE" in label_clean and "PRICE" in label_clean:
                    output_key = "Case Price"
                elif "UNIT" in label_clean and "PRICE" in label_clean:
                    output_key = "Unit Price"
                elif "DESCRIPTION" in field_type or "ITEM" in field_type:
                    output_key = "Item Name"
                elif "CODE" in field_type or "SKU" in field_type:
                    output_key = "Vendor Item Id"
                else:
                    output_key = None

                if output_key == 'Item Name':
                    temp_item_name += " " + field_text
                elif output_key == 'Unit Price' and not extracted_item["Unit Price"]:
                    extracted_item["Unit Price"] = field_text
                elif output_key == 'Case Price' and not extracted_item["Case Price"]:
                    extracted_item["Case Price"] = field_text
                elif output_key == 'Vendor Item Id' and not extracted_item["Vendor Item Id"]:
                    extracted_item["Vendor Item Id"] = field_text

            extracted_item["Item Name"] = temp_item_name.strip()

            # Add item if it contains meaningful info
            if extracted_item["Item Name"] or extracted_item["Unit Price"] or extracted_item["Case Price"]:
                line_items.append(extracted_item)
            for extracted_item in line_items:
                extracted_item["_id"] = str(ObjectId())
    return {"invoice_items": line_items}



def process_invoice_bytes(file_bytes):
    document_key = f"textract-invoices/{uuid.uuid4()}.pdf"

    try:
        s3_client.upload_fileobj(BytesIO(file_bytes), S3_BUCKET_NAME, document_key)
        start_response = textract_client.start_expense_analysis(
            DocumentLocation={'S3Object': {'Bucket': S3_BUCKET_NAME, 'Name': document_key}}
        )
        job_id = start_response['JobId']

        textract_response = poll_expense_job(job_id)
        if textract_response['JobStatus'] == 'FAILED':
            return {"error": "Textract job failed"}

        parsed_data = parse_expense_response(textract_response)
        return parsed_data

    except TimeoutError as e:
        return {"error": str(e)}
    except ClientError as e:
        return {"error": e.response['Error']['Message']}
    except Exception as e:
        return {"error": f"Unexpected: {str(e)}"}
    finally:
        try:
            s3_client.delete_object(Bucket=S3_BUCKET_NAME, Key=document_key)
        except Exception:
            pass


if __name__ == "__main__":
    file_bytes = sys.stdin.buffer.read()
    if not file_bytes:
        print(json.dumps({"error": "No file data received"}))
        sys.exit(1)

    result = process_invoice_bytes(file_bytes)
    print(json.dumps(result))
