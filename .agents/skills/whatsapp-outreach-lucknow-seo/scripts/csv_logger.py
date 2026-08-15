#!/usr/bin/env python3
"""
CSV Logger for WhatsApp Lucknow SEO Outreach Skill
Helps log CSV imports to prevent duplicate outreach
"""

import csv
import hashlib
import os
from datetime import datetime

LOG_FILE = "whatsapp-outreach-logs.csv"

def initialize_log():
    """Initialize the log file with headers if it doesn't exist"""
    if not os.path.exists(LOG_FILE):
        with open(LOG_FILE, 'w', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(['timestamp', 'filename', 'records_count', 'phone_hash', 'email_hash', 'status'])

def log_csv_import(filename, records_count, phone_numbers, emails, status="success"):
    """
    Log a CSV import for duplicate tracking

    Args:
        filename: Name of the CSV file imported
        records_count: Number of records in the CSV
        phone_numbers: List of phone numbers from the CSV
        emails: List of email addresses from the CSV
        status: Import status (success/failed)
    """
    # Create hashes for duplicate detection
    phone_string = "|".join(sorted([p.strip() for p in phone_numbers if p and str(p).strip()]))
    email_string = "|".join(sorted([e.strip().lower() for e in emails if e and str(e).strip()]))

    phone_hash = hashlib.md5(phone_string.encode()).hexdigest() if phone_string else ""
    email_hash = hashlib.md5(email_string.encode()).hexdigest() if email_string else ""

    timestamp = datetime.now().isoformat()

    with open(LOG_FILE, 'a', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow([timestamp, filename, records_count, phone_hash, email_hash, status])

    print(f"Logged import of {records_count} records from {filename}")

def check_for_duplicates(phone_numbers, emails):
    """
    Check if phone numbers or emails match previously imported data

    Args:
        phone_numbers: List of phone numbers to check
        emails: List of email addresses to check

    Returns:
        tuple: (is_duplicate, matching_records_info)
    """
    if not os.path.exists(LOG_FILE):
        return False, []

    # Create hashes for current data
    phone_string = "|".join(sorted([p.strip() for p in phone_numbers if p and str(p).strip()]))
    email_string = "|".join(sorted([e.strip().lower() for e in emails if e and str(e).strip()]))

    current_phone_hash = hashlib.md5(phone_string.encode()).hexdigest() if phone_string else ""
    current_email_hash = hashlib.md5(email_string.encode()).hexdigest() if email_string else ""

    matches = []

    with open(LOG_FILE, 'r', newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row['phone_hash'] == current_phone_hash and current_phone_hash:
                matches.append({
                    'type': 'phone',
                    'timestamp': row['timestamp'],
                    'filename': row['filename'],
                    'records': row['records_count']
                })
            if row['email_hash'] == current_email_hash and current_email_hash:
                matches.append({
                    'type': 'email',
                    'timestamp': row['timestamp'],
                    'filename': row['filename'],
                    'records': row['records_count']
                })

    return len(matches) > 0, matches

def get_import_history():
    """Get history of all CSV imports"""
    if not os.path.exists(LOG_FILE):
        return []

    history = []
    with open(LOG_FILE, 'r', newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            history.append(row)

    return history

if __name__ == "__main__":
    # Example usage
    initialize_log()
    print("CSV Logger initialized. Log file:", LOG_FILE)