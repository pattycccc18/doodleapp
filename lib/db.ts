import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = join(process.cwd(), 'data', 'db.json');

interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  profilePic?: string;
  streak: number;
  lastSubmissionDate?: string;
}

interface Drawing {
  id: string;
  userId: string;
  imageData: string;
  prompt: string;
  date: string;
  likes: string[];
  createdAt: string;
}

interface DailyPrompt {
  date: string;
  prompt: string;
}

interface Database {
  users: User[];
  drawings: Drawing[];
  dailyPrompts: DailyPrompt[];
}

function ensureDbExists(): Database {
  const dir = join(process.cwd(), 'data');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  if (!existsSync(DB_PATH)) {
    const initialDb: Database = {
      users: [],
      drawings: [],
      dailyPrompts: [],
    };
    writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2));
    return initialDb;
  }

  try {
    const content = readFileSync(DB_PATH, 'utf-8');
    if (!content.trim()) {
      const initialDb: Database = {
        users: [],
        drawings: [],
        dailyPrompts: [],
      };
      writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2));
      return initialDb;
    }
    return JSON.parse(content);
  } catch (error) {
    // If file is corrupted, recreate it
    const initialDb: Database = {
      users: [],
      drawings: [],
      dailyPrompts: [],
    };
    writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2));
    return initialDb;
  }
}

function readDb(): Database {
  return ensureDbExists();
}

function writeDb(data: Database): void {
  ensureDbExists();
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export function createUser(username: string, email: string, password: string): User {
  const db = readDb();
  const hashedPassword = bcrypt.hashSync(password, 10);
  const user: User = {
    id: Date.now().toString(),
    username,
    email,
    password: hashedPassword,
    streak: 0,
  };
  // Also store as passwordHash for backward compatibility
  (user as any).passwordHash = hashedPassword;
  db.users.push(user);
  writeDb(db);
  return user;
}

export function getUserByEmail(email: string): User | undefined {
  const db = readDb();
  const user = db.users.find((u) => u.email === email);
  if (user && (user as any).passwordHash && !user.password) {
    // Migrate passwordHash to password for compatibility
    user.password = (user as any).passwordHash;
  }
  return user;
}

export function getUserById(id: string): User | undefined {
  const db = readDb();
  const user = db.users.find((u) => u.id === id);
  if (user && (user as any).passwordHash && !user.password) {
    // Migrate passwordHash to password for compatibility
    user.password = (user as any).passwordHash;
  }
  return user;
}

export function getUserByUsername(username: string): User | undefined {
  const db = readDb();
  const user = db.users.find((u) => u.username === username);
  if (user && (user as any).passwordHash && !user.password) {
    // Migrate passwordHash to password for compatibility
    user.password = (user as any).passwordHash;
  }
  return user;
}

export function verifyPassword(user: User, password: string): boolean {
  // Handle both 'password' and 'passwordHash' field names for backward compatibility
  const passwordHash = (user as any).passwordHash || user.password;
  if (!passwordHash) {
    return false;
  }
  return bcrypt.compareSync(password, passwordHash);
}

export function createDrawing(
  userId: string,
  imageData: string,
  prompt: string,
  date: string
): Drawing {
  const db = readDb();
  const drawing: Drawing = {
    id: Date.now().toString(),
    userId,
    imageData,
    prompt,
    date,
    likes: [],
    createdAt: new Date().toISOString(),
  };
  db.drawings.push(drawing);
  
  // Update user streak
  const user = getUserById(userId);
  if (user) {
    const today = date;
    const lastSubmission = user.lastSubmissionDate;
    
    if (lastSubmission === today) {
      // Already submitted today, don't update streak
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      if (!lastSubmission || lastSubmission === yesterdayStr) {
        // Consecutive day or first submission
        user.streak = (user.streak || 0) + 1;
      } else {
        // Streak broken
        user.streak = 1;
      }
      
      user.lastSubmissionDate = today;
      const userIndex = db.users.findIndex((u) => u.id === userId);
      if (userIndex !== -1) {
        db.users[userIndex] = user;
      }
    }
  }
  
  writeDb(db);
  return drawing;
}

export function getDrawingsByDate(date: string): Drawing[] {
  const db = readDb();
  return db.drawings.filter((d) => d.date === date).sort((a, b) => b.likes.length - a.likes.length);
}

export function getDrawingById(id: string): Drawing | undefined {
  const db = readDb();
  return db.drawings.find((d) => d.id === id);
}

export function toggleLike(drawingId: string, userId: string): Drawing | null {
  const db = readDb();
  const drawing = db.drawings.find((d) => d.id === drawingId);
  if (!drawing) return null;

  const likeIndex = drawing.likes.indexOf(userId);
  if (likeIndex > -1) {
    drawing.likes.splice(likeIndex, 1);
  } else {
    drawing.likes.push(userId);
  }

  writeDb(db);
  return drawing;
}

export function getTopDrawings(limit: number = 10): Drawing[] {
  const db = readDb();
  return db.drawings
    .sort((a, b) => b.likes.length - a.likes.length)
    .slice(0, limit);
}

export function getUserDrawings(userId: string): Drawing[] {
  const db = readDb();
  return db.drawings
    .filter((d) => d.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getOrCreateDailyPrompt(date: string): DailyPrompt {
  const db = readDb();
  let prompt = db.dailyPrompts.find((p) => p.date === date);
  
  if (!prompt) {
    // Default prompt if none set
    prompt = {
      date,
      prompt: 'Draw something creative!',
    };
    db.dailyPrompts.push(prompt);
    writeDb(db);
  }
  
  return prompt;
}

export function setDailyPrompt(date: string, promptText: string): DailyPrompt {
  const db = readDb();
  const existingIndex = db.dailyPrompts.findIndex((p) => p.date === date);
  
  const prompt: DailyPrompt = {
    date,
    prompt: promptText,
  };
  
  if (existingIndex > -1) {
    db.dailyPrompts[existingIndex] = prompt;
  } else {
    db.dailyPrompts.push(prompt);
  }
  
  writeDb(db);
  return prompt;
}

export function updateUser(userId: string, updates: Partial<User>): User | null {
  const db = readDb();
  const userIndex = db.users.findIndex((u) => u.id === userId);
  if (userIndex === -1) return null;

  const user = db.users[userIndex];
  const updatedUser = { ...user, ...updates };
  
  // Don't allow password updates through this function
  delete (updatedUser as any).password;
  
  db.users[userIndex] = updatedUser;
  writeDb(db);
  return updatedUser;
}

