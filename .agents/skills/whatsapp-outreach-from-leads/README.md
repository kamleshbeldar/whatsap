# WhatsApp Outreach from Leads Skill

This skill helps generate personalized WhatsApp outreach messages from imported CSV lead data for Indian businesses, focusing on Google Business Profile/SEO/website improvement services.

## Files

- `SKILL.md` - Main skill instructions
- `references/lucknow-context.md` - Lucknow-specific business context and personalization tips
- `scripts/generate-message-template.js` - Helper script for generating message templates

## Usage

When you want to create follow-up messages after importing CSV leads:
1. Load this skill (it should trigger automatically when working with lead import data)
2. Follow the instructions in SKILL.md to analyze lead data and generate personalized messages
3. Use the references and scripts as needed for additional context and automation help

## Trigger Conditions

This skill will activate when:
- Working with lead import data in openwa
- Wanting to create follow-up messages after CSV import
- Viewing lead import history and wanting to contact specific leads
- Needing to create personalized outreach for businesses in Lucknow/India

## Dependencies

- No external dependencies - works with standard lead import data structure
- Helper script requires Node.js to run (optional)

## Customization

You can customize this skill for different regions or business types by:
1. Modifying the references/lucknow-context.md file for different locations
2. Adjusting the business focus detection logic in the script
3. Changing the message templates in SKILL.md