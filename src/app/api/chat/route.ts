import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { model, prompt } = await request.json();

    if (!model || !prompt) {
      return NextResponse.json(
        { error: 'Model and prompt are required' },
        { status: 400 }
      );
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    // Enhanced request parameters for DeepSeek models
    const isDeepSeekModel = model.includes('deepseek');
    const requestBody = {
      model: model,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: isDeepSeekModel ? 2000 : 1000, // DeepSeek can handle longer responses
      temperature: isDeepSeekModel ? 0.8 : 0.7, // Slightly higher for DeepSeek creativity
      top_p: 0.9,
      frequency_penalty: 0,
      presence_penalty: 0,
    };

    console.log(`Making request to model: ${model}`);

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'Multi-LLM Arena with DeepSeek',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error(`OpenRouter API error for model ${model}:`, errorData);
      
      return NextResponse.json(
        { 
          error: errorData.error?.message || 
                 `Model ${model} error: ${response.status} ${response.statusText}` 
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error(`Invalid response format from model ${model}:`, data);
      return NextResponse.json(
        { error: `Invalid response format from ${model}` },
        { status: 500 }
      );
    }

    console.log(`Successful response from model: ${model}`);

    return NextResponse.json({
      response: data.choices[0].message.content,
      usage: data.usage,
      model: model,
    });

  } catch (error) {
    console.error('API route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}