/**
 * Script to help generate WhatsApp outreach message templates from lead data
 * This is a helper tool for the whatsapp-outreach-from-leads skill
 */

const { parseCsv } = require('../../../dashboard/src/utils/csv');

/**
 * Determine business category focus from lead data
 */
function getBusinessFocus(lead) {
  const category = (lead.category || '').toLowerCase();
  const discoveryCategory = (lead.discovery_category || '').toLowerCase();

  // Food & Beverage
  if (category.includes('restaurant') ||
      category.includes('food') ||
      category.includes('cafe') ||
      category.includes('biryani') ||
      category.includes('kebab') ||
      discoveryCategory.includes('food & beverage')) {
    return 'food';
  }

  // Retail/Shopping
  if (category.includes('store') ||
      category.includes('shop') ||
      category.includes('retail') ||
      category.includes('textile') ||
      category.includes('chikan') ||
      category.includes('jewelry') ||
      discoveryCategory.includes('retail')) {
    return 'retail';
  }

  // Services
  if (category.includes('salon') ||
      category.includes('parlour') ||
      category.includes('clinic') ||
      category.includes('doctor') ||
      category.includes('dentist') ||
      category.includes('coaching') ||
      category.includes('institute') ||
      category.includes('repair') ||
      category.includes('service') ||
      discoveryCategory.includes('services')) {
    return 'services';
  }

  // Education
  if (category.includes('school') ||
      category.includes('college') ||
      category.includes('coaching') ||
      category.includes('institute') ||
      discoveryCategory.includes('education')) {
    return 'education';
  }

  // Healthcare
  if (category.includes('hospital') ||
      category.includes('clinic') ||
      category.includes('pharmacy') ||
      category.includes('doctor') ||
      discoveryCategory.includes('healthcare')) {
    return 'healthcare';
  }

  return 'general';
}

/**
 * Extract area/neighborhood from Lucknow address
 */
function extractLucknowArea(address) {
  if (!address) return '';

  const lucknowAreas = [
    'Hazratganj', 'Gomti Nagar', 'Aminabad', 'Aliganj',
    'Indira Nagar', 'Rajajipuram', 'Chowk', 'Kapoorthala',
    'Alambagh', 'Mahanagar', 'Vikas Nagar', 'Janakipuram',
    'LDA Colony', 'Aashiana', 'Kanpur Road'
  ];

  for (const area of lucknowAreas) {
    if (address.toUpperCase().includes(area.toUpperCase())) {
      return area;
    }
  }

  return '';
}

/**
 * Generate a personalized WhatsApp message based on lead data
 */
function generateOutreachMessage(lead) {
  const name = lead.name || 'Business';
  const category = lead.category || 'business';
  const rating = lead.rating || '0';
  const reviews = lead.reviews || '0';
  const websiteStatus = lead.website_status || 'unknown';
  const phone = lead.phone || '';
  const address = lead.address || '';
  const businessHours = lead.business_hours || '';
  const technologies = lead.technologies || '';
  const ownerName = lead.owner_name || '';

  const area = extractLucknowArea(address);
  const businessFocus = getBusinessFocus(lead);

  // Determine greeting based on time/context (simplified)
  const greeting = Math.random() > 0.5 ? "Namaste" : "Hello";

  // Base message components
  let message = `${greeting} ${name}! `;

  // Add specific observation
  if (rating && parseFloat(rating) >= 4.0) {
    message += `Noticed your ${category} has ${rating}������⭐ (${reviews} reviews). `;
  } else if (reviews && parseInt(reviews) > 50) {
    message += `Saw your ${category} has ${reviews} reviews from customers. `;
  }

  // Add website/social media observation
  if (websiteStatus === 'Inactive' || websiteStatus === '') {
    message += `Many Lucknow customers search for ${category} services online - I help businesses like yours get found easily. `;
  } else if (websiteStatus === 'Active') {
    message += `Your online presence can work harder to get you more customers. `;
  }

  // Add area-specific touch if we found it
  if (area) {
    message += `Being in ${area}, you know how important local visibility is. `;
  }

  // Add business-type specific value proposition
  switch (businessFocus) {
    case 'food':
      message += `I help Lucknow restaurants get more online visibility and delivery orders. `;
      break;
    case 'retail':
      message += `I help Lucknow stores like yours attract more local customers through Google optimization. `;
      break;
    case 'services':
      message += `I help Lucknow service businesses appear at the top of local search results. `;
      break;
    case 'education':
      message += `I help Lucknow institutes get discovered by more students and parents online. `;
      break;
    case 'healthcare':
      message += `I help Lucknow clinics and hospitals get found by patients searching for medical services. `;
      break;
    default:
      message += `I help Lucknow ${category} businesses improve their online presence so more local customers find you. `;
  }

  // Add call-to-action
  const ctaOptions = [
    "Open to a quick chat about how we can help?",
    "Free to discuss how we can get you more customers?",
    "Want to see how we helped similar businesses in your area?",
    "Can I show you what we've done for others like you?",
    "Would you be interested in a free online presence review?"
  ];

  const cta = ctaOptions[Math.floor(Math.random() * ctaOptions.length)];
  message += cta;

  // Ensure message is under 200 characters
  if (message.length > 200) {
    // Try to shorten by removing less critical parts
    message = `${greeting} ${name}! `;
    if (rating && parseFloat(rating) >= 4.0) {
      message += `Saw your great ${rating}������⭐ rating. `;
    }
    message += `I help Lucknow ${category} businesses get more online customers. ${ctaOptions[0]}`;
  }

  return message;
}

/**
 * Example usage with test data
 */
function testWithSampleData() {
  const sampleLeads = [
    {
      name: "Royal Biryani House",
      category: "Restaurant",
      discovery_category: "Food & Beverage",
      rating: "4.2",
      reviews: "128",
      phone: "9876543210",
      website: "royalbiryani.com",
      website_status: "Active",
      address: "Hazratganj, Lucknow",
      business_hours: "11:00 AM - 11:00 PM"
    },
    {
      name: "Lucky Beauty Parlour",
      category: "Beauty Salon",
      rating: "4.0",
      reviews: "89",
      phone: "",
      website: "",
      website_status: "Inactive",
      address: "Gomti Nagar, Lucknow"
    },
    {
      name: "Chikan Kreations",
      category: "Textile Store",
      rating: "4.5",
      reviews: "200",
      phone: "9123456789",
      website: "chikancreations.com",
      website_status: "Active",
      address: "Aminabad, Lucknow",
      business_hours: "10:00 AM - 8:00 PM",
      technologies: "WordPress, WooCommerce"
    }
  ];

  console.log("=== Sample WhatsApp Outreach Messages ===\n");
  sampleLeads.forEach((lead, index) => {
    console.log(`Lead #${index + 1}: ${lead.name}`);
    console.log(`Category: ${lead.category}`);
    console.log(`Rating: ${lead.rating} (${lead.reviews} reviews)`);
    console.log(`Website: ${lead.website_status}`);
    console.log(`Address: ${lead.address}`);
    console.log(`\nGenerated Message:\n${generateOutreachMessage(lead)}\n`);
    console.log(`Message Length: ${generateOutreachMessage(lead).length} characters\n`);
    console.log("---".repeat(20));
  });
}

// If run directly, execute the test
if (require.main === module) {
  testWithSampleData();
}

module.exports = {
  generateOutreachMessage,
  getBusinessFocus,
  extractLucknowArea
};