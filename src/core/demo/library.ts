import type { Book, Entry } from '../types';

/**
 * Demo library: public-domain classics with made-up sample ratings, so anyone can try Book Ranker
 * without a Goodreads file. Read dates spread over 2024 to 2026 show the year rankings. The first 12 are
 * already ranked to show the list in use.
 */
export const DEMO_BOOKS: Book[] = [
 {
  "id": "demo-1",
  "title": "Pride and Prejudice",
  "author": "Jane Austen",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2024-01-01"
 },
 {
  "id": "demo-2",
  "title": "Emma",
  "author": "Jane Austen",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2025-06-08"
 },
 {
  "id": "demo-3",
  "title": "Persuasion",
  "author": "Jane Austen",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2026-11-15"
 },
 {
  "id": "demo-4",
  "title": "Sense and Sensibility",
  "author": "Jane Austen",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2024-04-22"
 },
 {
  "id": "demo-5",
  "title": "Wuthering Heights",
  "author": "Emily Brontë",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2025-09-02"
 },
 {
  "id": "demo-6",
  "title": "Frankenstein",
  "author": "Mary Shelley",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "horror",
   "sci-fi"
  ],
  "dateRead": "2026-02-09"
 },
 {
  "id": "demo-7",
  "title": "Dracula",
  "author": "Bram Stoker",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "horror"
  ],
  "dateRead": "2024-07-16"
 },
 {
  "id": "demo-8",
  "title": "Strange Case of Dr Jekyll and Mr Hyde",
  "author": "Robert Louis Stevenson",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "horror"
  ],
  "dateRead": "2025-12-23"
 },
 {
  "id": "demo-9",
  "title": "Treasure Island",
  "author": "Robert Louis Stevenson",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2026-05-03"
 },
 {
  "id": "demo-10",
  "title": "Kidnapped",
  "author": "Robert Louis Stevenson",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2024-10-10"
 },
 {
  "id": "demo-11",
  "title": "Moby-Dick",
  "author": "Herman Melville",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2025-03-17"
 },
 {
  "id": "demo-12",
  "title": "Adventures of Huckleberry Finn",
  "author": "Mark Twain",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2026-08-24"
 },
 {
  "id": "demo-13",
  "title": "The Adventures of Tom Sawyer",
  "author": "Mark Twain",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2024-01-04"
 },
 {
  "id": "demo-14",
  "title": "The Adventures of Sherlock Holmes",
  "author": "Arthur Conan Doyle",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "mystery"
  ],
  "dateRead": "2025-06-11"
 },
 {
  "id": "demo-15",
  "title": "The Hound of the Baskervilles",
  "author": "Arthur Conan Doyle",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "mystery"
  ],
  "dateRead": "2026-11-18"
 },
 {
  "id": "demo-16",
  "title": "The Three Musketeers",
  "author": "Alexandre Dumas",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2024-04-25"
 },
 {
  "id": "demo-17",
  "title": "Twenty Thousand Leagues Under the Seas",
  "author": "Jules Verne",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "sci-fi",
   "adventure"
  ],
  "dateRead": "2025-09-05"
 },
 {
  "id": "demo-18",
  "title": "Around the World in Eighty Days",
  "author": "Jules Verne",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2026-02-12"
 },
 {
  "id": "demo-19",
  "title": "The Time Machine",
  "author": "H. G. Wells",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "sci-fi"
  ],
  "dateRead": "2024-07-19"
 },
 {
  "id": "demo-20",
  "title": "The War of the Worlds",
  "author": "H. G. Wells",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "sci-fi"
  ],
  "dateRead": "2025-12-26"
 },
 {
  "id": "demo-21",
  "title": "The Invisible Man",
  "author": "H. G. Wells",
  "rating": 2,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "sci-fi"
  ],
  "dateRead": "2026-05-06"
 },
 {
  "id": "demo-22",
  "title": "Great Expectations",
  "author": "Charles Dickens",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-10-13"
 },
 {
  "id": "demo-23",
  "title": "A Tale of Two Cities",
  "author": "Charles Dickens",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2025-03-20"
 },
 {
  "id": "demo-24",
  "title": "Oliver Twist",
  "author": "Charles Dickens",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2026-08-27"
 },
 {
  "id": "demo-25",
  "title": "Middlemarch",
  "author": "George Eliot",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-01-07"
 },
 {
  "id": "demo-26",
  "title": "Little Women",
  "author": "Louisa May Alcott",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2025-06-14"
 },
 {
  "id": "demo-27",
  "title": "The Picture of Dorian Gray",
  "author": "Oscar Wilde",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "horror"
  ],
  "dateRead": "2026-11-21"
 },
 {
  "id": "demo-28",
  "title": "The Importance of Being Earnest",
  "author": "Oscar Wilde",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "plays"
  ],
  "dateRead": "2024-04-01"
 },
 {
  "id": "demo-29",
  "title": "Alice's Adventures in Wonderland",
  "author": "Lewis Carroll",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "fantasy"
  ],
  "dateRead": "2025-09-08"
 },
 {
  "id": "demo-30",
  "title": "Through the Looking-Glass",
  "author": "Lewis Carroll",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "fantasy"
  ],
  "dateRead": "2026-02-15"
 },
 {
  "id": "demo-31",
  "title": "Peter Pan",
  "author": "J. M. Barrie",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "fantasy"
  ],
  "dateRead": "2024-07-22"
 },
 {
  "id": "demo-32",
  "title": "The Wind in the Willows",
  "author": "Kenneth Grahame",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "fantasy"
  ],
  "dateRead": "2025-12-02"
 },
 {
  "id": "demo-33",
  "title": "The Secret Garden",
  "author": "Frances Hodgson Burnett",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2026-05-09"
 },
 {
  "id": "demo-34",
  "title": "Heart of Darkness",
  "author": "Joseph Conrad",
  "rating": 2,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-10-16"
 },
 {
  "id": "demo-35",
  "title": "Crime and Punishment",
  "author": "Fyodor Dostoevsky",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2025-03-23"
 },
 {
  "id": "demo-36",
  "title": "Anna Karenina",
  "author": "Leo Tolstoy",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2026-08-03"
 },
 {
  "id": "demo-37",
  "title": "War and Peace",
  "author": "Leo Tolstoy",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-01-10"
 },
 {
  "id": "demo-38",
  "title": "Madame Bovary",
  "author": "Gustave Flaubert",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2025-06-17"
 },
 {
  "id": "demo-39",
  "title": "Don Quixote",
  "author": "Miguel de Cervantes",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2026-11-24"
 },
 {
  "id": "demo-40",
  "title": "The Scarlet Letter",
  "author": "Nathaniel Hawthorne",
  "rating": 2,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-04-04"
 },
 {
  "id": "demo-41",
  "title": "The Call of the Wild",
  "author": "Jack London",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2025-09-11"
 },
 {
  "id": "demo-42",
  "title": "The Jungle Book",
  "author": "Rudyard Kipling",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure"
  ],
  "dateRead": "2026-02-18"
 },
 {
  "id": "demo-43",
  "title": "Siddhartha",
  "author": "Hermann Hesse",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "philosophy"
  ],
  "dateRead": "2024-07-25"
 },
 {
  "id": "demo-44",
  "title": "The Age of Innocence",
  "author": "Edith Wharton",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "romance"
  ],
  "dateRead": "2025-12-05"
 },
 {
  "id": "demo-45",
  "title": "Mrs Dalloway",
  "author": "Virginia Woolf",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2026-05-12"
 },
 {
  "id": "demo-46",
  "title": "The Trial",
  "author": "Franz Kafka",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics"
  ],
  "dateRead": "2024-10-19"
 },
 {
  "id": "demo-47",
  "title": "Meditations",
  "author": "Marcus Aurelius",
  "rating": 5,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "philosophy"
  ],
  "dateRead": "2025-03-26"
 },
 {
  "id": "demo-48",
  "title": "The Republic",
  "author": "Plato",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "philosophy"
  ],
  "dateRead": "2026-08-06"
 },
 {
  "id": "demo-49",
  "title": "Beowulf",
  "author": "Unknown",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "poetry"
  ],
  "dateRead": "2024-01-13"
 },
 {
  "id": "demo-50",
  "title": "Leaves of Grass",
  "author": "Walt Whitman",
  "rating": 4,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "poetry"
  ],
  "dateRead": "2025-06-20"
 },
 {
  "id": "demo-51",
  "title": "Gulliver's Travels",
  "author": "Jonathan Swift",
  "rating": 3,
  "exclusiveShelf": "read",
  "shelves": [
   "read",
   "classics",
   "adventure",
   "fantasy"
  ],
  "dateRead": "2026-11-27"
 }
];

const PRE_RANKED = ["demo-14", "demo-35", "demo-6", "demo-1", "demo-22", "demo-47", "demo-27", "demo-3", "demo-29", "demo-17", "demo-7", "demo-36"];

export const DEMO_LOG: Entry[] = PRE_RANKED.map((id, at) => ({ t: 'place', id, at }));
