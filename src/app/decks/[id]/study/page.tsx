"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Card = { id: string; front: string; back: string };

export default function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const [allCards, setAllCards] = useState<Card[]>([]);
  const [remaining, setRemaining] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showFrontFirst, setShowFrontFirst] = useState(true);
  const [stillLearning, setStillLearning] = useState<Card[]>([]);
  const [knownCount, setKnownCount] = useState(0);
  const [roundComplete, setRoundComplete] = useState(false);
  const [allDone, setAllDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deckTitle, setDeckTitle] = useState("");

  useEffect(() => {
    loadCards();
  }, [id]);

  async function loadCards() {
    const { data: deck } = await supabase
      .from("decks")
      .select("title")
      .eq("id", id)
      .single();
    if (deck) setDeckTitle(deck.title);

    const { data } = await supabase
      .from("cards")
      .select("id, front, back")
      .eq("deck_id", id)
      .order("position");

    if (data && data.length > 0) {
      const shuffled = [...data].sort(() => Math.random() - 0.5);
      setAllCards(data);
      setRemaining(shuffled);
    }
    setLoading(false);
  }

  function handleKnow() {
    setKnownCount((k) => k + 1);
    advance();
  }

  function handleStillLearning() {
    setStillLearning((prev) => [...prev, remaining[currentIndex]]);
    advance();
  }

  function advance() {
    setFlipped(false);
    if (currentIndex + 1 < remaining.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setRoundComplete(true);
    }
  }

  function startNextRound() {
    if (stillLearning.length === 0) {
      setAllDone(true);
      return;
    }
    const shuffled = [...stillLearning].sort(() => Math.random() - 0.5);
    setRemaining(shuffled);
    setStillLearning([]);
    setCurrentIndex(0);
    setRoundComplete(false);
    setFlipped(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (allDone) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="text-center">
          <div className="text-5xl mb-4">&#127881;</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">All done!</h2>
          <p className="text-gray-600 mb-6">
            You&apos;ve mastered all {allCards.length} cards.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => {
                setKnownCount(0);
                setStillLearning([]);
                setAllDone(false);
                setRoundComplete(false);
                const shuffled = [...allCards].sort(() => Math.random() - 0.5);
                setRemaining(shuffled);
                setCurrentIndex(0);
                setFlipped(false);
              }}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 cursor-pointer"
            >
              Study Again
            </button>
            <button
              onClick={() => router.push(`/decks/${id}`)}
              className="bg-white text-gray-700 px-6 py-3 rounded-xl font-medium border border-gray-300 hover:bg-gray-50 cursor-pointer"
            >
              Back to Deck
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (roundComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Round Complete</h2>
          <div className="flex gap-8 justify-center mb-6">
            <div>
              <p className="text-3xl font-bold text-green-600">{knownCount}</p>
              <p className="text-sm text-gray-500">Got it</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-orange-500">
                {stillLearning.length}
              </p>
              <p className="text-sm text-gray-500">Still learning</p>
            </div>
          </div>
          {stillLearning.length > 0 ? (
            <button
              onClick={startNextRound}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 cursor-pointer"
            >
              Continue with {stillLearning.length} remaining
            </button>
          ) : (
            <button
              onClick={() => setAllDone(true)}
              className="bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 cursor-pointer"
            >
              Finish
            </button>
          )}
        </div>
      </div>
    );
  }

  const card = remaining[currentIndex];
  const displayFront = showFrontFirst ? card.front : card.back;
  const displayBack = showFrontFirst ? card.back : card.front;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => router.push(`/decks/${id}`)}
            className="text-gray-600 hover:text-gray-800 cursor-pointer"
          >
            &larr; {deckTitle}
          </button>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowFrontFirst(!showFrontFirst)}
              className="text-sm text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              Start with {showFrontFirst ? "back" : "front"}
            </button>
            <span className="text-sm text-gray-500">
              {currentIndex + 1} / {remaining.length}
            </span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{
              width: `${((currentIndex) / remaining.length) * 100}%`,
            }}
          />
        </div>
      </header>

      {/* Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <button
            onClick={() => setFlipped(!flipped)}
            className="w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-12 min-h-[300px] flex flex-col items-center justify-center cursor-pointer hover:shadow-xl transition-shadow"
          >
            <p className="text-xs uppercase tracking-wide text-gray-400 mb-4">
              {flipped
                ? showFrontFirst
                  ? "Definition"
                  : "Term"
                : showFrontFirst
                ? "Term"
                : "Definition"}
            </p>
            <p className="text-2xl font-medium text-gray-900 text-center">
              {flipped ? displayBack : displayFront}
            </p>
            {!flipped && (
              <p className="text-sm text-gray-400 mt-6">Tap to flip</p>
            )}
          </button>

          {/* Action buttons */}
          {flipped && (
            <div className="flex gap-4 mt-6">
              <button
                onClick={handleStillLearning}
                className="flex-1 bg-orange-50 text-orange-700 border border-orange-200 py-3 rounded-xl font-medium hover:bg-orange-100 transition-colors cursor-pointer"
              >
                Still learning
              </button>
              <button
                onClick={handleKnow}
                className="flex-1 bg-green-50 text-green-700 border border-green-200 py-3 rounded-xl font-medium hover:bg-green-100 transition-colors cursor-pointer"
              >
                Got it!
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
