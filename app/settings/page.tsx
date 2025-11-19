'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import Link from 'next/link';

interface Drawing {
  id: string;
  userId: string;
  imageData: string;
  prompt: string;
  date: string;
  likes: string[];
  createdAt: string;
}

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchUserDrawings();
    }
  }, [user]);

  const fetchUserDrawings = async () => {
    try {
      const res = await fetch('/api/user/drawings');
      if (res.ok) {
        const data = await res.json();
        setDrawings(data.drawings || []);
      }
    } catch (error) {
      console.error('Failed to fetch user drawings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <h1 className="text-4xl font-bold text-gray-800">Account Settings</h1>
            <Link
              href="/gallery"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Gallery
            </Link>
          </div>
        </div>

        {/* Profile Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Profile</h2>
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-gray-300 flex items-center justify-center">
              {user.profilePic ? (
                <img
                  src={user.profilePic}
                  alt={user.username}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-4xl text-gray-600 font-bold">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <p className="text-xl font-semibold text-gray-800">{user.username}</p>
              <p className="text-gray-600">{user.email}</p>
              <div className="mt-2">
                <span className="text-sm text-gray-600">Streak: </span>
                <span className="font-bold text-orange-600">{user.streak} days 🔥</span>
              </div>
            </div>
          </div>
        </div>

        {/* Streak History */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Streak History</h2>
          <div className="flex items-center gap-2">
            {Array.from({ length: Math.min(user.streak, 30) }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold"
              >
                {i + 1}
              </div>
            ))}
            {user.streak === 0 && (
              <p className="text-gray-600">Start your streak by submitting a drawing!</p>
            )}
          </div>
        </div>

        {/* Past Drawings */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Past Drawings</h2>
          {drawings.length === 0 ? (
            <p className="text-gray-600">No drawings yet. Create your first one!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {drawings.map((drawing) => (
                <div key={drawing.id} className="border rounded-lg p-4">
                  <img
                    src={drawing.imageData}
                    alt={drawing.prompt}
                    className="w-full h-auto rounded mb-2"
                  />
                  <p className="text-sm font-semibold text-gray-800">{drawing.prompt}</p>
                  <p className="text-xs text-gray-600">
                    {new Date(drawing.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-600">❤️ {drawing.likes.length} likes</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

