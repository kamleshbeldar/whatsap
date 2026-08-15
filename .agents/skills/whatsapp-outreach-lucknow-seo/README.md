# WhatsApp Lucknow SEO Outreach Skill

This skill helps you create personalized WhatsApp outreach messages for Lucknow-based businesses focused on Google Business Profile, SEO, and website services.

## Features
- Processes CSV lead data with specific headers
- Logs imports to prevent duplicate outreach
- Generates context-specific, non-generic messages
- Tailored for Lucknow/Indian market context
- Focuses on GBP, SEO, and website services

## CSV Headers Expected
The skill expects CSV data with these exact headers:
- name, category, discovery_category, lead_score, lead_tier, rating, reviews, phone, phone_confidence, email, email_confidence, email_maps, website, website_status, social_profiles, social_profiles_maps, whatsapp, contact_page, technologies, owner_name, address, business_hours, price_range, plus_code, status, latitude, longitude, place_id, maps_url, grid_latitude, grid_longitude

## How to Use
1. Prepare your CSV lead data with the expected headers
2. Run the skill: `/whatsapp-outreach-lucknow-seo`
3. Follow the workflow steps:
   - Import and log CSV data (duplicate prevention)
   - Analyze each lead
   - Generate personalized WhatsApp messages
   - Format for WhatsApp delivery
   - Track outreach

## Duplicate Prevention
The skill automatically:
- Checks for previous imports before processing new data
- Creates hashes of phone numbers and emails for comparison
- Prevents contacting the same leads repeatedly
- Logs all imports to `whatsapp-outreach-logs.csv`

## Scripts
- `scripts/csv_logger.py`: Helper script for CSV logging operations

## Examples
See the SKILL.md file for detailed examples of generated messages for:
- Restaurants with websites
- Salons needing website help
- Medical clinics with GMB listings

## Best Practices
- Use appropriate Hindi-English mix for Lucknow audience
- Reference specific Lucknow areas when known
- Always offer value before asking for anything
- Keep messages short and mobile-friendly
- Check that messages show you've actually looked at their business