---
name: whatsapp-outreach-from-leads
description: Generate personalized WhatsApp outreach messages from imported CSV lead data for Indian businesses, focusing on Google Business Profile/SEO/website improvement services. Trigger when user wants to create follow-up messages after lead import or when viewing lead import history.
---

# WhatsApp Outreach from Imported Leads

## When to Use

- After importing CSV leads to create personalized follow-up messages
- When viewing lead import history and wanting to contact specific leads
- For businesses in Lucknow/India needing GBP/SEO/website assistance
- When you have lead data with business details like category, website, rating, etc.

## Instructions

1. **Analyze the Lead Data**
   - Examine all available fields from the CSV import: name, category, website, rating, reviews, phone, address, business hours, technologies, etc.
   - Identify the business type from category/discovery_category fields
   - Check website status and social media presence
   - Note the lead score/tier for prioritization
   - Look at rating and reviews to gauge customer satisfaction

2. **Determine Outreach Focus**
   - Based on website_status: If "Inactive" or poor, focus on website creation/improvement
   - Based on social_profiles_maps: If empty/weak, focus on social media/GMB setup
   - Based on technologies: If outdated or missing key tech, suggest upgrades
   - Based on category: Tailor message to specific business needs (restaurants need menu visibility, salons need booking systems, etc.)
   - Based on rating/reviews: If low, mention reputation management; if high, mention leveraging positive reviews

3. **Craft Personalized Message (Indian/Lucknow Context)**
   - Start with a polite greeting in Hindi/English mix common in Lucknow ("Namaste" or "Hello")
   - Reference specific details from their business (name, location, category)
   - Mention something specific you noticed (e.g., "I saw your restaurant in Hazratganj has great 4.2 rating...")
   - Clearly state how you can help with their specific GBP/SEO/website needs
   - Keep message concise (under 200 characters for WhatsApp)
   - Include a clear, low-pressure call-to-action (ask if they're open to a quick chat)
   - Use respectful tone appropriate for Indian business culture
   - Reference Lucknow/local context when relevant (mention nearby landmarks if visible from address)

4. **Message Templates by Business Type**
   - **Restaurants/Food** (category contains "Restaurant", "Food", "Cafe", etc.):
     *"Namaste {name}! Noticed your {category} in {area} has {rating}��⭐ ({reviews} reviews). Many diners search online before visiting - I help Lucknow restaurants get more online visibility through Google & website improvements. Open to a quick chat about filling more tables?"*
   
   - **Retail/Shopping** (category contains "Store", "Shop", "Retail", etc.):
     *"Hello {name}! Your {category} at {address} looks great. I help Lucknow stores like yours attract more local customers through Google Business optimization and simple websites. Would you like to see how we helped similar stores in Gomti Nagar increase foot traffic?"*
   
   - **Services** (Salons, Clinics, Repair, etc.):
     *"Hi {name}! Saw your {category} service has {rating} rating. Many Lucknow residents search for {category} services online daily - I help businesses like yours appear at the top of those searches. Free to discuss how we can get you more {specific service} inquiries?"*
   
   - **General/Unclear Category**:
     *"Namaste {name}! I help Lucknow {category} businesses improve their online presence so more local customers find you. Noticed your {website_status} website - want to see how we can make it work harder for you?"*

4. **Personalization Tactics**
   - Use the business name exactly as provided
   - Extract area/neighborhood from address (look for Lucknow areas: Hazratganj, Gomti Nagar, Aminabad, etc.)
   - Reference specific details: "I saw your website mentions {specific detail from website/social}"
   - If phone confidence is high, mention calling as an option: "Can I call you at {phone} to discuss?"
   - Use rating visually: {rating}��⭐
   - Mention review count when impressive: "{reviews} reviews from happy customers"

5. **Timing and Follow-up**
   - Send messages during business hours (10am-6pm Lucknow time)
   - If no response in 2 days, send a gentler follow-up: "Just checking if you saw my message about helping {name} get more online customers?"
   - Track which message variations get better responses in your notes
   - Always respect if they say not interested - move to next lead

6. **What to Avoid**
   - Don't make unrealistic promises ("guaranteed #1 ranking")
   - Don't use overly technical jargon
   - Don't send same generic message to everyone
   - Don't ignore specific business details they provided
   - Don't make it sound like a mass marketing blast

7. **Quality Check Before Sending**
   - Does it mention at least 2 specific details from their data?
   - Is it under 200 characters?
   - Does it sound like it's from a real person who researched them?
   - Is the call-to-action clear but low-pressure?
   - Does it respect Indian business communication norms?

## Examples

**Input Lead Data:**
```
name: "Royal Biryani House"
category: "Restaurant"
discovery_category: "Food & Beverage"
rating: "4.2"
reviews: "128"
phone: "9876543210"
website: "royalbiryani.com"
website_status: "Active"
address: "Hazratganj, Lucknow"
business_hours: "11:00 AM - 11:00 PM"
```
**Output Message:**
"Namaste Royal Biryani House! Saw your Hazratganj restaurant has 4.2��⭐ (128 reviews). Many biryani lovers search online before visiting - I help Lucknow restaurants get more online visibility. Open to a quick chat about filling more evening tables?"

**Input Lead Data:**
```
name: "Lucky Beauty Parlour"
category: "Beauty Salon"
rating: "4.0"
reviews: "89"
phone: ""
website: ""
website_status: "Inactive"
address: "Gomti Nagar, Lucknow"
```
**Output Message:**
"Hello Lucky Beauty Parlour! Noted your Gomti Nagar salon doesn't have a website yet. Many Lucknow residents search for beauty services online daily - I help salons like yours get found easily with simple websites & Google listings. Free to discuss how we can get you more bridal/mehendi inquiries?"

## Notes

- Always prioritize leads with higher lead_score/lead_tier when possible
- For leads with no phone, focus on WhatsApp as primary contact method
- Use email confidence/phone confidence to determine best contact method
- Remember that in Indian business culture, building rapport first is important
- Consider timing around lunch (1-2pm) and evening (6-8pm) when business owners might check phones
- Track which combinations of business type + message approach work best in Lucknow market