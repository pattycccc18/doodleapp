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
  user?: {
    username: string;
    profilePic?: string;
  };
}

export default function GalleryPage() {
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
      fetchDrawings();
    }
  }, [user]);

  const fetchDrawings = async () => {
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await fetch('/api/drawings', {
        headers: { timezone },
      });
      if (res.ok) {
        const data = await res.json();
        setDrawings(data.drawings || []);
      }
    } catch (error) {
      console.error('Failed to fetch drawings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (drawingId: string) => {
    if (!user) return;
    
    // Optimistically update UI
    setDrawings((prev) =>
      prev.map((d) => {
        if (d.id === drawingId) {
          const isCurrentlyLiked = d.likes.includes(user.id);
          return {
            ...d,
            likes: isCurrentlyLiked
              ? d.likes.filter((id) => id !== user.id) // Unlike
              : [...d.likes, user.id], // Like
          };
        }
        return d;
      })
    );

    try {
      const res = await fetch(`/api/drawings/${drawingId}/like`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        // Update with server response to ensure consistency
        setDrawings((prev) =>
          prev.map((d) => (d.id === drawingId ? data.drawing : d))
        );
      } else {
        // Revert on error
        fetchDrawings();
      }
    } catch (error) {
      console.error('Failed to like drawing:', error);
      // Revert on error
      fetchDrawings();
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

  const isLiked = (drawing: Drawing) => {
    return user && drawing.likes.includes(user.id);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-50 p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Daily Gallery</h1>
            <div className="flex items-center gap-4">
              <div className="bg-white rounded-lg px-4 py-2 shadow-md">
                <span className="text-sm text-gray-600">Streak: </span>
                <span className="font-bold text-orange-600">{user.streak} days 🔥</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/leaderboard"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Leaderboard
            </Link>
            <Link href="/settings">
              <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center cursor-pointer hover:bg-gray-400 transition-colors">
                {user.profilePic ? (
                  <img
                    src={user.profilePic}
                    alt={user.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-gray-600 font-bold">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky Notes Grid */}
      <div className="max-w-7xl mx-auto">
        {drawings.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-xl text-gray-600">No drawings yet today. Be the first!</p>
            <Link
              href="/draw"
              className="mt-4 inline-block px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Create Drawing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {drawings.map((drawing) => (
              <div
                key={drawing.id}
                className="bg-yellow-100 p-4 rounded-lg shadow-lg transform rotate-1 hover:rotate-0 transition-transform cursor-pointer"
                style={{
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.08)',
                }}
              >
                <div className="mb-3">
                  <img
                    src={drawing.imageData}
                    alt={drawing.prompt}
                    className="w-full h-auto rounded border-2 border-gray-300"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLike(drawing.id);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all font-medium ${
                      isLiked(drawing)
                        ? 'bg-red-500 text-white hover:bg-red-600 shadow-md'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                    title={isLiked(drawing) ? 'Unlike' : 'Like'}
                  >
                    <span className="text-lg">{isLiked(drawing) ? '❤️' : '🤍'}</span>
                    <span className="text-sm font-semibold">{drawing.likes.length}</span>
                  </button>
                  <span className="text-xs text-gray-600">
                    {drawing.user?.username || 'Anonymous'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

