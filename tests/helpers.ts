import type { Book } from '../src/core/types';

export function makeBooks(n: number, rating: (i: number) => Book['rating'] = () => 0): Book[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    title: `Book ${i}`,
    author: `Author ${i % 7}`,
    rating: rating(i),
    exclusiveShelf: 'read',
    shelves: ['read', i % 2 ? 'odd' : 'even'],
  }));
}
