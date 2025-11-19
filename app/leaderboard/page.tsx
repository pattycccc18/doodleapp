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

export default function LeaderboardPage() {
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
      fetchLeaderboard();
    }
  }, [user]);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch('/api/drawings/leaderboard');
      if (res.ok) {
        const data = await res.json();
        setDrawings(data.drawings || []);
      }
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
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
        fetchLeaderboard();
      }
    } catch (error) {
      console.error('Failed to like drawing:', error);
      // Revert on error
      fetchLeaderboard();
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Leaderboard</h1>
            <p className="text-gray-600">Top drawings with the most likes</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/gallery"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Gallery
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

      {/* Leaderboard */}
      <div className="max-w-7xl mx-auto">
        {drawings.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-xl text-gray-600">No drawings yet. Be the first!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {drawings.map((drawing, index) => (
              <div
                key={drawing.id}
                className="bg-white rounded-lg shadow-lg p-6 flex items-center gap-6"
              >
                <div className="flex-shrink-0">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-2xl font-bold text-white">
                    #{index + 1}
                  </div>
                </div>
                <div className="flex-1">
                  <img
                    src={drawing.imageData}
                    alt={drawing.prompt}
                    className="max-w-xs h-auto rounded border-2 border-gray-300"
                  />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    {drawing.prompt}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    by {drawing.user?.username || 'Anonymous'}
                  </p>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(drawing.id);
                      }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all font-medium ${
                        isLiked(drawing)
                          ? 'bg-red-500 text-white hover:bg-red-600 shadow-md'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                      title={isLiked(drawing) ? 'Unlike' : 'Like'}
                    >
                      <span className="text-lg">{isLiked(drawing) ? '❤️' : '🤍'}</span>
                      <span className="font-semibold">{drawing.likes.length} likes</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

