"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Card = {
  id: string;
  front: string;
  back: string;
  position: number;
};

type Deck = {
  id: string;
  title: string;
  description: string;
};

export default function DeckPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [editingCard, setEditingCard] = useState<string | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");
  const [descValue, setDescValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDeck();
    loadCards();
  }, [id]);

  async function loadDeck() {
    const { data } = await supabase
      .from("decks")
      .select("*")
      .eq("id", id)
      .single();
    if (data) {
      setDeck(data);
      setTitleValue(data.title);
      setDescValue(data.description || "");
    }
  }

  async function loadCards() {
    const { data } = await supabase
      .from("cards")
      .select("*")
      .eq("deck_id", id)
      .order("position");
    if (data) setCards(data);
  }

  async function addCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;

    await supabase.from("cards").insert({
      deck_id: id,
      front: newFront.trim(),
      back: newBack.trim(),
      position: cards.length,
    });

    setNewFront("");
    setNewBack("");
    loadCards();
  }

  async function updateCard(cardId: string) {
    await supabase
      .from("cards")
      .update({ front: editFront, back: editBack })
      .eq("id", cardId);
    setEditingCard(null);
    loadCards();
  }

  async function deleteCard(cardId: string) {
    await supabase.from("cards").delete().eq("id", cardId);
    loadCards();
  }

  async function saveDeckTitle() {
    await supabase
      .from("decks")
      .update({ title: titleValue, description: descValue })
      .eq("id", id);
    setEditingTitle(false);
    loadDeck();
  }

  async function handleCsvImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text.split("\n").filter((l) => l.trim());
    const newCards: { deck_id: string; front: string; back: string; position: number }[] = [];

    for (const line of lines) {
      // Support both comma and tab delimited
      const separator = line.includes("\t") ? "\t" : ",";
      const parts = line.split(separator).map((p) => p.trim().replace(/^"|"$/g, ""));
      if (parts.length >= 2 && parts[0] && parts[1]) {
        newCards.push({
          deck_id: id,
          front: parts[0],
          back: parts[1],
          position: cards.length + newCards.length,
        });
      }
    }

    if (newCards.length > 0) {
      await supabase.from("cards").insert(newCards);
      loadCards();
    }

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function deleteDeck() {
    if (!confirm("Delete this deck and all its cards?")) return;
    await supabase.from("decks").delete().eq("id", id);
    router.push("/dashboard");
  }

  if (!deck) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-gray-600 hover:text-gray-800 cursor-pointer"
          >
            &larr; Back to decks
          </button>
          <button
            onClick={deleteDeck}
            className="text-sm text-red-500 hover:text-red-700 cursor-pointer"
          >
            Delete deck
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Deck title */}
        {editingTitle ? (
          <div className="mb-6">
            <input
              type="text"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              className="w-full text-2xl font-bold border border-gray-300 rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            <input
              type="text"
              value={descValue}
              onChange={(e) => setDescValue(e.target.value)}
              placeholder="Description"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                onClick={saveDeckTitle}
                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer"
              >
                Save
              </button>
              <button
                onClick={() => setEditingTitle(false)}
                className="text-gray-600 px-3 py-1.5 text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <button
              onClick={() => setEditingTitle(true)}
              className="text-left cursor-pointer"
            >
              <h2 className="text-2xl font-bold text-gray-900">{deck.title}</h2>
              {deck.description && (
                <p className="text-gray-500 mt-1">{deck.description}</p>
              )}
            </button>
          </div>
        )}

        {/* Study / Learn buttons */}
        {cards.length >= 2 && (
          <div className="flex gap-3 mb-8">
            <button
              onClick={() => router.push(`/decks/${id}/study`)}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Study Flashcards
            </button>
            {cards.length >= 4 && (
              <button
                onClick={() => router.push(`/decks/${id}/learn`)}
                className="flex-1 bg-purple-600 text-white py-3 rounded-xl font-medium hover:bg-purple-700 transition-colors cursor-pointer"
              >
                Learn (Multiple Choice)
              </button>
            )}
          </div>
        )}

        {/* Import CSV */}
        <div className="mb-6">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={handleCsvImport}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
          >
            Import from CSV
          </button>
          <span className="text-xs text-gray-400 ml-2">
            (front, back — comma or tab separated)
          </span>
        </div>

        {/* Cards list */}
        <div className="space-y-3 mb-6">
          {cards.map((card, i) => (
            <div
              key={card.id}
              className="bg-white rounded-xl p-4 shadow-sm border border-gray-200"
            >
              {editingCard === card.id ? (
                <div>
                  <input
                    type="text"
                    value={editFront}
                    onChange={(e) => setEditFront(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Front"
                  />
                  <input
                    type="text"
                    value={editBack}
                    onChange={(e) => setEditBack(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Back"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateCard(card.id)}
                      className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingCard(null)}
                      className="text-gray-600 px-3 py-1.5 text-sm cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <span className="text-xs text-gray-400 mr-2">{i + 1}</span>
                    <span className="font-medium text-gray-900">{card.front}</span>
                    <span className="text-gray-400 mx-2">&mdash;</span>
                    <span className="text-gray-600">{card.back}</span>
                  </div>
                  <div className="flex gap-2 ml-4 shrink-0">
                    <button
                      onClick={() => {
                        setEditingCard(card.id);
                        setEditFront(card.front);
                        setEditBack(card.back);
                      }}
                      className="text-gray-400 hover:text-gray-600 text-sm cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteCard(card.id)}
                      className="text-gray-400 hover:text-red-500 text-sm cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add card form */}
        <form
          onSubmit={addCard}
          className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 border-dashed"
        >
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Front (term)"
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
            <input
              type="text"
              placeholder="Back (definition)"
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
            <button
              type="submit"
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 shrink-0 cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
