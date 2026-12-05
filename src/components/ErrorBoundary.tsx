import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'अपेक्षित प्रक्रिया में कोई तकनीकी बाधा आ गई।',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'किसी तकनीकी कारण से यह पृष्ठ लोड नहीं हो सका। कृपया पुनः प्रयास करें।';
      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'डेटा तक पहुँचने की अनुमति अस्वीकृत हुई। कृपया सुनिश्चित करें कि आप लॉगिन हैं।';
      }

      return (
        <div className="min-h-screen bg-[#FBF7F0] text-[#1C1917] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-[#DDD3C2] bg-[#F5EFE4] p-8 rounded-xl text-center">
            <h2 className="font-display-hi text-2xl mb-3 text-[#1C1917]">क्षमा करें, एक अवरोध आया</h2>
            <p className="font-ui-hi text-sm text-[#57534E] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors"
            >
              पृष्ठ पुनः लोड करें
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
