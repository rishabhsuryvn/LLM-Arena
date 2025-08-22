"use client";

import { useState } from "react";
import {
  Send,
  Bot,
  Loader2,
  Check,
  X,
  Zap,
  Code,
  Brain,
  Copy,
  CheckCheck,
} from "lucide-react";

// Available models configuration
const AVAILABLE_MODELS = [
  {
    id: "openai/gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    icon: Brain,
    color: "bg-green-50 border-green-200 text-green-800",
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Claude 3.5 Sonnet",
    provider: "Anthropic",
    icon: Brain,
    color: "bg-orange-50 border-orange-200 text-orange-800",
  },
  {
    id: "deepseek/deepseek-chat",
    name: "DeepSeek Chat",
    provider: "DeepSeek",
    icon: Zap,
    color: "bg-purple-50 border-purple-200 text-purple-800",
  },
  {
    id: "deepseek/deepseek-coder",
    name: "DeepSeek Coder",
    provider: "DeepSeek",
    icon: Code,
    color: "bg-indigo-50 border-indigo-200 text-indigo-800",
  },
  {
    id: "google/gemini-pro-1.5",
    name: "Gemini 1.5 Pro",
    provider: "Google",
    icon: Brain,
    color: "bg-blue-50 border-blue-200 text-blue-800",
  },
  {
    id: "meta-llama/llama-3.1-8b-instruct",
    name: "Llama 3.1 8B",
    provider: "Meta",
    icon: Brain,
    color: "bg-teal-50 border-teal-200 text-teal-800",
  },
  {
    id: "mistralai/mistral-7b-instruct",
    name: "Mistral 7B",
    provider: "Mistral",
    icon: Brain,
    color: "bg-red-50 border-red-200 text-red-800",
  },
];

interface ModelResponse {
  id: string;
  name: string;
  provider: string;
  response: string;
  loading: boolean;
  error: string | null;
  responseTime?: number;
  icon: any;
  color: string;
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [selectedModels, setSelectedModels] = useState<string[]>([
    "openai/gpt-4o",
    "anthropic/claude-3.5-sonnet",
    "deepseek/deepseek-chat",
  ]);
  const [responses, setResponses] = useState<ModelResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>(
    {}
  );

  const handleModelToggle = (modelId: string) => {
    setSelectedModels((prev) =>
      prev.includes(modelId)
        ? prev.filter((id) => id !== modelId)
        : [...prev, modelId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || selectedModels.length === 0) return;

    setIsLoading(true);
    setCopiedStates({}); // Reset copy states on new submission

    // Initialize responses
    const initialResponses: ModelResponse[] = selectedModels.map((modelId) => {
      const model = AVAILABLE_MODELS.find((m) => m.id === modelId)!;
      return {
        id: modelId,
        name: model.name,
        provider: model.provider,
        response: "",
        loading: true,
        error: null,
        icon: model.icon,
        color: model.color,
      };
    });

    setResponses(initialResponses);

    // Make concurrent requests to all selected models
    const promises = selectedModels.map(async (modelId) => {
      const startTime = Date.now();
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            prompt: prompt,
          }),
        });

        const data = await response.json();
        const responseTime = Date.now() - startTime;

        if (!response.ok) {
          throw new Error(data.error || "Failed to get response");
        }

        return {
          modelId,
          response: data.response,
          responseTime,
          error: null,
        };
      } catch (error) {
        return {
          modelId,
          response: "",
          responseTime: Date.now() - startTime,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    });

    // Update responses as they complete
    promises.forEach(async (promise) => {
      const result = await promise;
      setResponses((prev) =>
        prev.map((response) =>
          response.id === result.modelId
            ? {
                ...response,
                response: result.response,
                loading: false,
                error: result.error,
                responseTime: result.responseTime,
              }
            : response
        )
      );
    });

    // Wait for all to complete
    await Promise.all(promises);
    setIsLoading(false);
  };

  const clearResponses = () => {
    setResponses([]);
    setPrompt("");
    setCopiedStates({});
  };

  const copyToClipboard = async (text: string, modelId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStates((prev) => ({ ...prev, [modelId]: true }));
      setTimeout(() => {
        setCopiedStates((prev) => ({ ...prev, [modelId]: false }));
      }, 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        setCopiedStates((prev) => ({ ...prev, [modelId]: true }));
        setTimeout(() => {
          setCopiedStates((prev) => ({ ...prev, [modelId]: false }));
        }, 2000);
      } catch (fallbackErr) {
        console.error("Fallback copy failed: ", fallbackErr);
      }
      document.body.removeChild(textArea);
    }
  };

  const copyAllResponses = () => {
    const allResponses = responses
      .filter((r) => r.response && !r.error)
      .map((r) => `**${r.name} (${r.provider})**:\n${r.response}\n\n---\n`)
      .join("\n");

    if (allResponses) {
      copyToClipboard(
        `# Multi-LLM Comparison Results\n\n**Prompt**: ${prompt}\n\n${allResponses}`,
        "all"
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Multi-LLM Arena
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Compare responses from multiple AI models
          </p>
        </div>

        {/* Model Selection */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg p-6 mb-6 border border-white/50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-800">
              Select Models to Compare
            </h2>
            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
              {selectedModels.length} selected
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {AVAILABLE_MODELS.map((model) => {
              const IconComponent = model.icon;
              const isSelected = selectedModels.includes(model.id);
              return (
                <button
                  key={model.id}
                  onClick={() => handleModelToggle(model.id)}
                  className={`p-4 rounded-xl border-2 transition-all duration-200 text-left hover:scale-105 hover:shadow-md ${
                    isSelected
                      ? `${model.color} border-opacity-100 shadow-md scale-105`
                      : "border-slate-200 bg-white hover:border-slate-300 text-slate-700 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <IconComponent
                      className={`w-5 h-5 ${
                        isSelected ? "" : "text-slate-400"
                      }`}
                    />
                    {isSelected && <Check className="w-5 h-5 text-current" />}
                  </div>
                  <div className="font-semibold text-sm mb-1">{model.name}</div>
                  <div className="text-xs opacity-70">{model.provider}</div>
                  {model.id.includes("deepseek") && (
                    <div className="mt-2 text-xs bg-white/50 px-2 py-1 rounded">
                      {model.id.includes("coder")
                        ? "Code Expert"
                        : "General Chat"}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          {selectedModels.length === 0 && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-amber-800 text-sm flex items-center">
                <Bot className="w-4 h-4 mr-2" />
                Please select at least one model to compare responses.
              </p>
            </div>
          )}
        </div>

        {/* Prompt Input */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg p-6 mb-6 border border-white/50">
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Your Prompt
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter your prompt here..."
                rows={4}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-slate-700 placeholder-slate-400 bg-white/50"
                disabled={isLoading}
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={
                  isLoading || !prompt.trim() || selectedModels.length === 0
                }
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-semibold shadow-lg"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : (
                  <Send className="w-5 h-5 mr-2" />
                )}
                {isLoading ? "Generating Responses..." : "Compare Models"}
              </button>

              {responses.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={clearResponses}
                    className="px-6 py-3 bg-slate-200 text-slate-700 rounded-xl hover:bg-slate-300 transition-colors duration-200 font-medium"
                  >
                    Clear Results
                  </button>
                </>
              )}
            </div>
          </form>
        </div>

        {/* Responses */}
        {responses.length > 0 && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-slate-800 mb-2">
                Model Responses
              </h3>
            </div>

            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {responses.map((response) => {
                const IconComponent = response.icon;
                return (
                  <div
                    key={response.id}
                    className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-white/50 overflow-hidden"
                  >
                    <div
                      className={`p-4 border-b ${response.color
                        .replace("bg-", "border-")
                        .replace("-50", "-200")}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${response.color}`}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-800 text-lg">
                              {response.name}
                            </h3>
                            <p className="text-sm text-slate-600">
                              {response.provider}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {response.response &&
                            !response.loading &&
                            !response.error && (
                              <button
                                onClick={() =>
                                  copyToClipboard(
                                    response.response,
                                    response.id
                                  )
                                }
                                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors duration-200 group"
                                title="Copy response"
                              >
                                {copiedStates[response.id] ? (
                                  <CheckCheck className="w-4 h-4 text-green-600" />
                                ) : (
                                  <Copy className="w-4 h-4 text-slate-600 group-hover:text-slate-800" />
                                )}
                              </button>
                            )}
                          <div className="text-right">
                            {response.loading && (
                              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                            )}
                            {response.error && (
                              <X className="w-5 h-5 text-red-500" />
                            )}
                            {response.responseTime && !response.error && (
                              <div className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                {response.responseTime}ms
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6">
                      {response.loading && (
                        <div className="flex items-center justify-center py-12">
                          <div className="text-center">
                            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-2" />
                            <div className="text-slate-500">
                              Generating response...
                            </div>
                          </div>
                        </div>
                      )}

                      {response.error && (
                        <div className="text-red-600 text-sm bg-red-50 p-4 rounded-lg border border-red-200">
                          <div className="flex items-center mb-2">
                            <X className="w-4 h-4 mr-2" />
                            <span className="font-semibold">
                              Error occurred
                            </span>
                          </div>
                          {response.error}
                        </div>
                      )}

                      {response.response && (
                        <div className="relative group">
                          <div className="prose prose-slate max-w-none">
                            <div className="text-slate-700 whitespace-pre-wrap text-sm leading-relaxed">
                              {response.response}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
