export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

function uniqueHeaders(source: string[]): string[] {
  const used = new Set<string>();
  return source.map((header, index) => {
    const base = header.trim() || `column_${index + 1}`;
    let key = base;
    let suffix = 2;
    while (used.has(key)) {
      key = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(key);
    return key;
  });
}

/** Parses standard comma-separated files, including quoted commas, escaped quotes, and CRLF rows. */
export function parseCsv(source: string): ParsedCsv {
  const input = source.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && input[index + 1] === '\n') index += 1;
      row.push(field);
      records.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  const headerRow = records.shift();
  if (!headerRow || headerRow.length === 0 || !headerRow.some(value => value.trim())) {
    throw new Error('CSV needs a header row');
  }

  const headers = uniqueHeaders(headerRow);
  const rows = records
    .filter(record => record.some(value => value.trim()))
    .map(record =>
      headers.reduce<Record<string, string>>((fields, header, index) => {
        fields[header] = record[index] ?? '';
        return fields;
      }, {}),
    );

  return { headers, rows };
}

export function inferPhoneColumn(headers: string[]): string {
  return (
    headers.find(header => /^(phone|phone_number|mobile|mobile_number|number|whatsapp|whatsapp_number|contact|contact_number)$/i.test(header.trim())) ??
    ''
  );
}
