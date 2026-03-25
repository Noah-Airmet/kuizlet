"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Card = { id: string; front: string; back: string };
type CardWithConfidence = Card & { confidence: number };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function LearnPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const [cards, setCards] = useState<CardWithConfidence[]>([]);
  const [queue, setQueue] = useState<CardWithConfidence[]>([]);
  const [currentCard, setCurrentCard] = useState<CardWithConfidence | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [masteredCount, setMasteredCount] = useState(0);
  const [allDone, setAllDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deckTitle, setDeckTitle] = useState("");

  const MASTERY_THRESHOLD = 2;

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

    if (data && data.length >= 4) {
      const withConfidence = data.map((c) => ({ ...c, confidence: 0 }));
      setCards(withConfidence);
      const initialQueue = buildQueue(withConfidence);
      setQueue(initialQueue.slice(1));
      if (initialQueue.length > 0) {
        setupQuestion(initialQueue[0], withConfidence);
      }
    }
    setLoading(false);
  }

  // Build a weighted queue: lower confidence = more frequent
  function buildQueue(cardList: CardWithConfidence[]): CardWithConfidence[] {
    const unmastered = cardList.filter((c) => c.confidence < MASTERY_THRESHOLD);
    if (unmastered.length === 0) return [];

    const weighted: CardWithConfidence[] = [];
    for (const card of unmastered) {
      // Cards with 0 confidence appear 3 times, 1 confidence appears 1 time
      const weight = Math.max(1, 3 - card.confidence);
      for (let i = 0; i < weight; i++) {
        weighted.push(card);
      }
    }
    return shuffle(weighted);
  }

  const setupQuestion = useCallback(
    (card: CardWithConfidence, allCards: CardWithConfidence[]) => {
      setCurrentCard(card);
      setSelected(null);
      setIsCorrect(null);

      // Pick 3 wrong answers
      const wrongCards = shuffle(
        allCards.filter((c) => c.id !== card.id)
      ).slice(0, 3);
      const allOptions = shuffle([
        card.back,
        ...wrongCards.map((c) => c.back),
      ]);
      setOptions(allOptions);
    },
    []
  );

  function handleSelect(answer: string) {
    if (selected !== null) return; // Already answered
    setSelected(answer);
    const correct = answer === currentCard!.back;
    setIsCorrect(correct);

    // Update confidence
    setCards((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== currentCard!.id) return c;
        return {
          ...c,
          confidence: correct
            ? Math.min(c.confidence + 1, MASTERY_THRESHOLD)
            : 0,
        };
      });

      // Check if all mastered
      const mastered = updated.filter(
        (c) => c.confidence >= MASTERY_THRESHOLD
      ).length;
      setMasteredCount(mastered);

      if (mastered === updated.length) {
        setTimeout(() => setAllDone(true), 1200);
      }

      return updated;
    });
  }

  function nextQuestion() {
    // Use the latest cards state
    setCards((latestCards) => {
      let nextQueue = [...queue];

      if (nextQueue.length === 0) {
        nextQueue = buildQueue(latestCards);
      }

      if (nextQueue.length === 0) {
        setAllDone(true);
        return latestCards;
      }

      const next = nextQueue[0];
      // Find the updated version of this card
      const updatedNext = latestCards.find((c) => c.id === next.id) || next;
      setQueue(nextQueue.slice(1));
      setupQuestion(updatedNext, latestCards);

      return latestCards;
    });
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
          <div className="text-5xl mb-4">&#11088;</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Amazing! All mastered!
          </h2>
          <p className="text-gray-600 mb-6">
            You&apos;ve learned all {cards.length} cards.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => {
                const reset = cards.map((c) => ({ ...c, confidence: 0 }));
                setCards(reset);
                setMasteredCount(0);
                setAllDone(false);
                const q = buildQueue(reset);
                setQueue(q.slice(1));
                if (q.length > 0) setupQuestion(q[0], reset);
              }}
              className="bg-purple-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-purple-700 cursor-pointer"
            >
              Learn Again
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

  if (!currentCard) return null;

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
          <span className="text-sm text-gray-500">
            {masteredCount} / {cards.length} mastered
          </span>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-purple-600 transition-all duration-300"
            style={{
              width: `${(masteredCount / cards.length) * 100}%`,
            }}
          />
        </div>
      </header>

      {/* Question */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-6">
            <p className="text-xs uppercase tracking-wide text-gray-400 mb-3">
              What is the definition of:
            </p>
            <p className="text-2xl font-medium text-gray-900">
              {currentCard.front}
            </p>
          </div>

          {/* Options */}
          <div className="space-y-3">
            {options.map((option, i) => {
              let classes =
                "w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ";
              if (selected === null) {
                classes +=
                  "bg-white border-gray-200 hover:border-indigo-300 hover:bg-indigo-50";
              } else if (option === currentCard.back) {
                classes += "bg-green-50 border-green-400 text-green-800";
              } else if (option === selected && !isCorrect) {
                classes += "bg-red-50 border-red-400 text-red-800";
              } else {
                classes += "bg-white border-gray-200 opacity-60";
              }

              return (
                <button
                  key={i}
                  onClick={() => handleSelect(option)}
                  className={classes}
                  disabled={selected !== null}
                >
                  <span className="text-sm font-medium text-gray-400 mr-3">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>

          {/* Next button */}
          {selected !== null && (
            <div className="mt-6 text-center">
              <p
                className={`text-lg font-medium mb-3 ${
                  isCorrect ? "text-green-600" : "text-red-600"
                }`}
              >
                {isCorrect ? "Correct!" : `Incorrect — the answer is: ${currentCard.back}`}
              </p>
              {!allDone && (
                <button
                  onClick={nextQuestion}
                  className="bg-purple-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-purple-700 cursor-pointer"
                >
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
