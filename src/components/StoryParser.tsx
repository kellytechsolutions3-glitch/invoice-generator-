import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { Invoice } from '../types';

interface StoryParserProps {
  onParsed: (parsedInvoice: Partial<Invoice>) => void;
}

export default function StoryParser({ onParsed }: StoryParserProps) {
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleParse = async () => {
    if (!story.trim()) {
      setError('Please type or paste a description of your work first.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to parse the story.');
      }

      const data = await response.json();
      onParsed(data);
      setStory(''); // Clear after successful parse
    } catch (err: any) {
      console.error('Parsing story failed:', err);
      setError(err.message || 'An error occurred while analyzing your text with Gemini.');
    } finally {
      setLoading(false);
    }
  };

  const loadExample = (text: string) => {
    setStory(text);
    setError(null);
  };

  const examples = [
    {
      label: "Freelance Plumber",
      text: "I did some plumbing repair work for Sipho Dlamini (sipho.dlamini@email.com) yesterday. I charged a R450 call-out fee. I replaced 2 faulty pipe seals which cost R120 each, and it took me 3 hours of labor at a rate of R350 per hour. The invoice number should be INV-402."
    },
    {
      label: "Consultant / Tutor",
      text: "Consulting work for Mrs. Lerato Molefe (lerato.molefe@cloud.co.za). I hosted a 4-hour advanced Excel training workshop on Friday. The rate we agreed on is R850 per hour. I also drafted a custom financial model for them, which I charged a flat R2,200 for. Set the invoice number as INV-Excel-99."
    },
    {
      label: "Photographer / Creative",
      text: "Creative photoshoot for Thabo's Coffee Shop (thabo@coffeecafe.co.za). I shot products for 5 hours at R1,200/hr. Then I edited 30 final images at a flat rate of R150 per image. The invoice number is INV-8012."
    }
  ];

  return (
    <div id="story-parser-container" className="bg-[#0F0F11] rounded-2xl border border-slate-800 p-6 shadow-md">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-indigo-950/40 border border-indigo-500/20 rounded-xl text-indigo-400">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-serif text-white tracking-wide">AI Invoice Generator</h2>
          <p className="text-xs text-slate-400">Describe the work you performed in plain language, and Gemini will build the line items for you.</p>
        </div>
      </div>

      <div className="space-y-4">
        <textarea
          id="story-textarea"
          value={story}
          onChange={(e) => setStory(e.target.value)}
          placeholder="e.g., I did some web design work for Thabo. I charged a flat fee of R3500 for the landing page development, and then spent 4 hours on copywriting at R400/hr. His email is thabo@design.co.za."
          className="w-full h-36 p-4 rounded-xl border border-slate-800 bg-[#0A0A0B] text-slate-200 placeholder-slate-500 focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500 outline-none text-sm transition resize-none font-sans"
          disabled={loading}
        />

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2 p-3 bg-red-950/20 border border-red-900/40 rounded-xl text-red-400 text-xs"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-slate-500">Or try an example:</span>
            {examples.map((ex, i) => (
              <button
                key={i}
                id={`example-btn-${i}`}
                onClick={() => loadExample(ex.text)}
                className="text-xs bg-[#0A0A0B] hover:bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-medium transition cursor-pointer"
                disabled={loading}
              >
                {ex.label}
              </button>
            ))}
          </div>

          <button
            id="parse-story-button"
            onClick={handleParse}
            disabled={loading || !story.trim()}
            className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition shadow-sm ${
              loading || !story.trim()
                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/20 cursor-pointer active:scale-95'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gemini is analyzing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Invoice</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
