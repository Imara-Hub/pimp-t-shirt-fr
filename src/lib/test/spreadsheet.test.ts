import { describe, expect, it } from 'vitest';
import { findColumns, parseCsv, readSpreadsheet, readWholeNumber, toCsv } from '../spreadsheet';

describe('parseCsv', () => {
  it('reads quoted cells with commas, quotes and line breaks, as Excel writes them', () => {
    expect(parseCsv('\uFEFFName,Colours\r\n"Club polo","White, Red"\r\n"Say ""hi""","a\nb"\r\n')).toEqual([
      ['Name', 'Colours'],
      ['Club polo', 'White, Red'],
      ['Say "hi"', 'a\nb'],
    ]);
  });

  it('reads semicolons when Excel used them', () => {
    expect(parseCsv('Name;Price\nTee;15000')).toEqual([
      ['Name', 'Price'],
      ['Tee', '15000'],
    ]);
  });

  it('reads back what toCsv writes', () => {
    const rows = [['Name', 'Colours'], ['Tee', 'Black, "Navy"']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe('readWholeNumber', () => {
  it('reads money as people type it', () => {
    expect(readWholeNumber('15,000')).toBe(15000);
    expect(readWholeNumber('TZS 15 000')).toBe(15000);
    expect(readWholeNumber('15000.0')).toBe(15000);
    expect(readWholeNumber('')).toBeNull();
    expect(readWholeNumber('15.5')).toBe('invalid');
    expect(readWholeNumber('-3')).toBe('invalid');
  });
});

describe('findColumns', () => {
  it('finds columns by English or Swahili name, in any order, and lists required ones missing', () => {
    const columns = { name: { names: ['Name', 'Jina'], required: true }, price: { names: ['Price', 'Bei'], required: true } };
    expect(findColumns(['BEI', ' jina '], columns)).toEqual({ at: { name: 1, price: 0 }, missing: [] });
    expect(findColumns(['Name'], columns).missing).toEqual(['Price']);
  });
});

describe('readSpreadsheet', () => {
  it('refuses a file that is not Excel or CSV, and a file with no rows', async () => {
    await expect(readSpreadsheet(new File(['x'], 'list.txt'))).rejects.toThrow('Choose an Excel (.xlsx) or CSV file.');
    await expect(readSpreadsheet(new File(['Name\n'], 'list.csv'))).rejects.toThrow('The file has no rows under its headings.');
    await expect(readSpreadsheet(new File(['not a zip'], 'list.xlsx'))).rejects.toThrow('This Excel file could not be read');
  });
});
