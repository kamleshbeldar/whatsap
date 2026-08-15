---
name: whatsapp-local-outreach
description: Create grounded WhatsApp outreach or follow-up copy for Indian local businesses from CSV lead data. Use for Google Business Profile, Google Maps, local SEO, website conversion, Lucknow business outreach, or WhatsApp follow-up campaigns. Trigger when a user imports CSV leads, asks to write outreach messages, or needs a local business follow-up sequence.
---

# WhatsApp Local Outreach

## When to Use

- The user has a CSV lead row with fields like name, category, rating, reviews, website, address, phone, and business details.
- They want a WhatsApp message for a local business in India, especially Lucknow, for GBP, Maps, SEO, website, or lead nurturing.
- They need a personalized outreach message rather than a generic mass template.
- They want a fallback prompt when no custom user prompt is supplied.

## Goal

Generate messages that feel researched, specific, and useful to a real local business owner in India. The tone should be polite, concise, and conversion-oriented without sounding spammy or robotic.

## Instructions

1. Read the CSV lead data carefully.
   - Treat blank values as missing; do not fabricate details.
   - Prioritize real evidence from the lead row: business name, category, address, rating, reviews, website, website_status, social_profiles, phone, WhatsApp, discovery_category, technologies, and status.
   - If details are missing, make the message useful but generic enough that it still feels relevant.

2. Choose the angle based on what is actually visible.
   - If website is missing or weak: focus on website creation or improvement.
   - If Google Business Profile or Maps data is incomplete: focus on GBP optimization, photos, reviews, and local map visibility.
   - If rating/reviews are strong: mention their reputation and suggest leveraging trusted reviews.
   - If rating/reviews are weak: mention that making it easier for customers to find them online can increase trust.
   - If category is restaurant, saloon, clinic, showroom, hotel, real-estate, or repair: keep the offer tied to their business context and customer acquisition.
   - If no category is available: keep it broad but still useful for local visibility and lead generation.

3. Write in a natural Indian business tone.
   - Use "Namaste" or "Hello" depending on the business vibe.
   - Keep it polite, respectful, and brief.
   - Prefer a polished Hindi-English mix when it sounds natural for Lucknow, such as "Namaste {name} ji" or "Hello {name}, I noticed...".
   - Avoid stiff corporate jargon or fake urgency.

4. Make it specific and grounded.
   - Mention at least 1-2 facts from the lead: name, category, location, rating, review count, website status, or area.
   - If the address includes a Lucknow-area cue like Hazratganj, Gomti Nagar, Aliganj, Aminabad, or Indira Nagar, use it naturally.
   - If the business has a strong rating, cite it; if not, keep the message around visibility and trust rather than praising the brand too much.
   - Mention Google Business Profile, website, SEO, local listings, and trust-building as actual customer acquisition levers.

5. Keep the message short and conversion-friendly.
   - Ideal WhatsApp length: 1-3 short paragraphs, around 120-220 characters for the core message, or slightly longer if needed for context.
   - End with a light CTA such as: "Would you be open to a quick 10-minute chat?" or "Open to a quick look at what can be improved?"
   - Do not promise guaranteed rankings or instant growth.
   - Do not sound like a mass marketing blast.

6. Follow-up logic.
   - If the user asks for a follow-up, write a second message that is shorter and softer.
   - Example follow-up: "Just checking if you saw my message about helping {name} get more local customers through Google/website improvements. If useful, I can share a quick idea."
   - Space follow-ups by 2-3 days and keep the tone respectful.

7. Default fallback prompt when the user gives no custom prompt.
   - Use this as the generic starting point: "Create a grounded WhatsApp outreach message for this lead using the business details in the CSV. Make it specific, helpful, and relevant to a local business in Lucknow/India. Focus on Google Business Profile, SEO, Maps visibility, or website improvement where appropriate. Keep it brief, polite, and conversion-friendly, with a soft call to action."

## Message Formula

Use this pattern when needed:

- Greeting: "Namaste {Business Name} team" or "Hello {Business Name}"
- Observation: mention a real fact from the CSV
- Relevance: explain how GBP/SEO/website improvements can help
- CTA: ask for a brief chat or audit
- Sign-off: short, warm, professional

## Examples

### Example 1: Restaurant, strong rating
Input lead:
- name: Royal Biryani House
- category: Restaurant
- rating: 4.2
- reviews: 128
- address: Hazratganj, Lucknow
- website_status: active

Output:
"Namaste Royal Biryani House team! I noticed your Hazratganj restaurant has a strong 4.2 rating and 128 reviews — that’s a great sign of trust. Many diners find restaurants through Google and local search before they visit. I help Lucknow food businesses get more local visibility through better Google Business profile and website conversion. Open to a quick chat?"

### Example 2: Salon, no website
Input lead:
- name: Glow Studio
- category: Beauty Salon
- website_status: missing
- rating: 4.5
- reviews: 89
- address: Gomti Nagar, Lucknow

Output:
"Hello Glow Studio! I noticed your Gomti Nagar salon has a strong 4.5 rating from 89 reviews, but no website yet. Many local customers look for salons on Google before booking. I help businesses like yours get found online and turn more local searches into inquiries. Would you be open to a quick call to see what can be improved?"

### Example 3: General local business with limited data
Input lead:
- name: Modern Traders
- category: Retail Shop
- website_status: incomplete
- address: Aliganj, Lucknow
- phone: +91 98765 43210

Output:
"Namaste Modern Traders! I noticed your business in Aliganj could benefit from a stronger local online presence. Many local buyers search on Google before they visit a shop, and a clearer Google Business profile + website helps convert that interest into real customers. Would you be open to a quick chat about improving visibility?"

## Quality Check Before Sending

- Does it clearly reference at least one real fact from the lead?
- Does it sound like a person who looked at the business, not a generic spam template?
- Is the message valuable for a local business owner in Lucknow/India?
- Is the CTA low-pressure and clear?
- Is it still brief enough for WhatsApp?

## Red Flags to Avoid

- Generic lines with no business-specific context
- Overpromising results or guaranteed rankings
- Using US-style cold outreach language that feels out of place
- Talking about the wrong service for the business type
- Long paragraphs with no clear ask

## Best Practice

When the user provides a full CSV, build the message from the most relevant fields first: category, phone, location, website status, rating, reviews, and any visible trust signal. The best outreach feels like a useful observation, not a mass campaign.
