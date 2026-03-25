"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Deck = {
  id: string;
  title: string;
  description: string;
  created_at: string;
  card_count: number;
};

export default function DashboardPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    loadDecks();
    loadUser();
  }, []);

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUserName(user.user_metadata.full_name || user.user_metadata.name || "User");
    }
  }

  async function loadDecks() {
    const { data: decksData } = await supabase
      .from("decks")
      .select("id, title, description, created_at")
      .order("updated_at", { ascending: false });

    if (decksData) {
      const decksWithCounts = await Promise.all(
        decksData.map(async (deck) => {
          const { count } = await supabase
            .from("cards")
            .select("*", { count: "exact", head: true })
            .eq("deck_id", deck.id);
          return { ...deck, card_count: count || 0 };
        })
      );
      setDecks(decksWithCounts);
    }
    setLoading(false);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("decks")
      .insert({ title, description, user_id: user.id })
      .select()
      .single();

    if (data) {
      router.push(`/decks/${data.id}`);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Kuizlet</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{userName}</span>
            <button
              onClick={handleSignOut}
              className="text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Your Decks</h2>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            + New Deck
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl p-6 shadow-sm mb-6 border border-gray-200"
          >
            <input
              type="text"
              placeholder="Deck title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-lg font-medium border border-gray-300 rounded-lg px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
              required
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 cursor-pointer"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-gray-600 px-4 py-2 hover:text-gray-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : decks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No decks yet. Create your first one!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((deck) => (
              <button
                key={deck.id}
                onClick={() => router.push(`/decks/${deck.id}`)}
                className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow text-left cursor-pointer"
              >
                <h3 className="font-semibold text-gray-900 text-lg mb-1">
                  {deck.title}
                </h3>
                {deck.description && (
                  <p className="text-gray-500 text-sm mb-3">{deck.description}</p>
                )}
                <p className="text-sm text-indigo-600 font-medium">
                  {deck.card_count} {deck.card_count === 1 ? "card" : "cards"}
                </p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
