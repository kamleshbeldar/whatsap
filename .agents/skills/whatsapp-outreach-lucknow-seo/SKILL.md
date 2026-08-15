---
name: whatsapp-outreach-lucknow-seo
description: Create personalized WhatsApp outreach messages for Lucknow-based businesses from CSV lead data, focused on Google Business Profile, SEO, and website services. Logs CSV imports for duplicate filtering and generates context-specific messages that drive engagement.
---

# WhatsApp Lucknow SEO Outreach Skill

## When to Use This Skill
Use this skill when you need to:
- Generate personalized WhatsApp messages for Lucknow-based local businesses
- Outreach for Google Business Profile optimization, local SEO, or website services
- Process CSV lead data and avoid duplicate outreach
- Create messages that feel personal and relevant to the recipient's business context
- Run follow-up sequences for WhatsApp lead generation campaigns

## Overview
This skill helps you create effective, personalized WhatsApp outreach messages specifically tailored for Lucknow-based businesses. It processes CSV lead data, logs imports to prevent duplicates, and generates messages that reference specific aspects of the business (like their Google Business listing, website, or SEO needs) rather than using generic templates.

The skill focuses on the Lucknow market context, understanding that businesses here respond better to messages that show local awareness and address specific pain points relevant to North Indian local businesses.

## Workflow

### Step 1: Import and Log CSV Data
1. When you receive CSV lead data with the specified headers:
   - name, category, discovery_category, lead_score, lead_tier, rating, reviews, phone, phone_confidence, email, email_confidence, email_maps, website, website_status, social_profiles, social_profiles_maps, whatsapp, contact_page, technologies, owner_name, address, business_hours, price_range, plus_code, status, latitude, longitude, place_id, maps_url, grid_latitude, grid_longitude
2. Log the import to a file for duplicate tracking:
   - Create/append to `whatsapp-outreach-logs.csv` in the current directory
   - Record: timestamp, filename, number of records imported, hash of phone numbers/emails for duplicate detection
   - Before processing new data, check against this log to avoid contacting the same leads repeatedly

### Step 2: Analyze Lead Data
For each lead, examine:
- Business name and category (to personalize the message)
- Current website status and social media presence
- Rating and review count (indicates reputation management needs)
- Discovery category (how they were found - useful for context)
- Technologies used (if available, to understand their tech stack)
- Address and location (to confirm Lucknow relevance)

### Step 3: Generate Personalized Message
Create a WhatsApp message that:
- Starts with a warm, culturally appropriate greeting (using "Namaste" or "Hello" based on context)
- References something specific about their business (name, category, or location)
- Mentions their Google Business listing, website, or online presence (based on available data)
- Identifies a specific, helpful observation (not criticism) about their current digital presence
- Offers a clear, low-pressure next step (like a free audit or consultation)
- Keeps the message under 3-4 short paragraphs for WhatsApp readability
- Uses Hindi-English mix appropriately for Lucknow audience when beneficial
- Avoids sounding like a generic template

### Message Personalization Guidelines:
**For businesses with websites:**
- Reference something specific you noticed (design, loading speed, mobile friendliness, clear contact info)
- Example: "Namaste [Name] ji, I checked your website and noticed it loads quickly on mobile - that's great for customer experience!"

**For businesses with Google Business listings:**
- Comment on their listing completeness, reviews, or photos
- Example: "Hello [Name] ji, saw your GMB listing has [X] reviews - that's excellent social proof! Adding regular posts could help reach even more local customers."

**For businesses needing website help:**
- If website_status indicates issues or no website
- Example: "Namaste [Name] ji, many [category] businesses in Lucknow are getting more customers online. A simple, mobile-friendly website could help you showcase your [specific service/product] to people searching nearby."

**For restaurants/food businesses:**
- Focus on reservations, menu visibility, or online ordering
- Example: "Hello [Name] ji, delicious food deserves to be found easily! Many Lucknow diners search online before choosing where to eat. Could I show you how to get more reservation requests through Google?"

**For service businesses (salons, clinics, etc.):**
- Focus on appointments and inquiries
- Example: "Namaste [Name] ji, I noticed your salon gets good reviews! Making it easy for Lucknow residents to book appointments online could fill your calendar even more."

### Step 4: Format for WhatsApp
- Use short paragraphs (1-2 sentences each)
- Include appropriate emojis sparingly (1-2 max per message)
- Use proper spacing for readability on mobile
- Include a clear but soft call-to-action
- Sign off with your name/organization

### Step 5: Track Outreach
After sending messages, update your tracking:
- Log which leads were messaged
- Record date/time of outreach
- Note any responses for follow-up sequencing

## Examples

### Example 1: Restaurant with Website
**Input Data:**
```
name: "Royal Lucknow Biryani"
category: "Restaurant"
website: "www.royallucknowbiryani.com"
website_status: "active"
rating: "4.2"
reviews: "156"
address: "Hazratganj, Lucknow"
```

**Generated Message:**
```
Namaste Royal Lucknow Biryani team! �� 👋

I was searching for the best biryani in Lucknow and came across your website - it looks delicious! The online menu is easy to browse, which is great for customers deciding what to order.

I help Lucknow restaurants like yours get more online orders and reservations through simple Google Business optimizations. Would you be open to a quick, free look at how to get more food lovers finding you online?

Best wishes,
[Your Name]
```

### Example 2: Salon Needing Website Help
**Input Data:**
```
name: "Glamour Studio"
category: "Beauty Salon"
website: "" 
website_status: "missing"
rating: "4.5"
reviews: "89"
address: "Gomti Nagar, Lucknow"
discovery_category: "beauty_services"
```

**Generated Message:**
```
Hello Glamour Studio team! �� 💇‍�♀��️

Your salon's 4.5 rating from 89 reviews in Gomti Nagar is impressive! Many Lucknow residents search online for trusted salons before visiting.

A simple website showing your services, prices, and easy booking options could help you reach even more customers looking for beauty services in your area. I'd be happy to show you how this has worked for similar salons in Lucknow.

Would you prefer I share this over WhatsApp or schedule a quick call?

Warm regards,
[Your Name]
```

### Example 3: Medical Clinic with GMB Listing
**Input Data:**
```
name: "Lucky Health Clinic"
category: "Medical Clinic"
website: "luckyhealthclinic.com"
website_status: "active"
social_profiles: "facebook: luckyhealthclinic"
rating: "4.7"
reviews: "234"
address: "Aliganj, Lucknow"
```

**Generated Message:**
```
Namaste Lucky Health Clinic team! �� 🏥

Your clinic's strong online presence with a 4.7 rating from 234 reviews is wonderful to see! It's clear Lucknow residents trust your healthcare services.

Many clinics like yours are finding that regular Google Business posts about health tips, vaccination camps, or specialist availability help them connect with more patients seeking reliable care in Lucknow.

Could I share a few specific ideas that have worked well for medical clinics in your area?

Respectfully,
[Your Name]
```

## Duplicate Prevention
Before processing any CSV import:
1. Check `whatsapp-outreach-logs.csv` for previous imports
2. Create a hash of phone numbers and email addresses from new data
3. Compare against hashes in the log to identify potential duplicates
4. For duplicates, either skip or tag for review based on last contact date
5. After successful import, add entry to log with:
   - Timestamp: [current ISO timestamp]
   - Filename: [source CSV name]
   - Records: [count]
   - PhoneHash: [hash of all phone numbers]
   - EmailHash: [hash of all email addresses]
   - Status: [success/failed]

## Best Practices for Lucknow Market
1. **Language Mix**: Use Hindi greetings ("Namaste", "Ji") appropriately but keep body in English for professionalism
2. **Local References**: Mention specific Lucknow areas (Hazratganj, Gomti Nagar, Aliganj, etc.) when known
3. **Cultural Context**: Respect business hierarchies, use appropriate titles
4. **Timing**: Consider Lucknow business hours and prayer times when scheduling follow-ups
5. **Value First**: Always offer something helpful before asking for anything in return
6. **Visual Appeal**: Lucknow businesses respond well to messages that show you've actually looked at their specific business

## Quality Check
Before sending any message, ask:
- Does this show I actually looked at their specific business?
- Would this make sense to a Lucknow business owner?
- Is the tone respectful and helpful, not pushy?
- Is it easy to read on a mobile phone?
- Does it give them a clear, low-pressure next step?

---
*Note: This skill assumes you have basic access to check websites, Google Business listings, and social media profiles manually or through available tools. The personalization comes from your observations, not automated scraping.*