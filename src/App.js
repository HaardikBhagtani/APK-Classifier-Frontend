import React, { useState, useEffect, useCallback } from 'react';
import { Upload, FileCode, CheckCircle, XCircle, AlertCircle, Activity, Shield, Info } from 'lucide-react';

const APKClassifier = () => {
  const [activeTab, setActiveTab] = useState('analyzer');
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [totalAnalyzed, setTotalAnalyzed] = useState(null);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const COUNTER_API = process.env.REACT_APP_COUNTER_API;
  const BACKEND_API = process.env.REACT_APP_BACKEND_API;
  const CONTACT_EMAIL = process.env.REACT_APP_EMAIL;

  const extractCounterValue = (data) => {
    if (data?.data?.up_count !== undefined) {
      const up = data.data.up_count;
      const down = data.data.down_count || 0;
      return up - down;
    }
    return null;
  };

  const fetchCounter = useCallback(async () => {
    try {
      const response = await fetch(COUNTER_API);
      const data = await response.json();
      const value = extractCounterValue(data);
      setTotalAnalyzed(value);
    } catch (err) {
      console.error('Failed to fetch counter:', err);
    }
  }, [COUNTER_API]);

  useEffect(() => {
    fetchCounter();

    const interval = setInterval(() => {
      fetchCounter();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchCounter]);

  const incrementCounter = async () => {
    try {
      await fetch(`${COUNTER_API}/up`, { method: 'GET' });
      fetchCounter();
    } catch (err) {
      console.error('Failed to increment counter:', err);
    }
  };


  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith('.apk')) {
      setFile(droppedFile);
      setError(null);
    } else {
      setError('Please upload a valid APK file');
    }
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.name.endsWith('.apk')) {
      setFile(selectedFile);
      setError(null);
    } else {
      setError('Please upload a valid APK file');
    }
  };

  const analyzeAPK = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);
    setResults(null);
    setFeedbackGiven(false);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(BACKEND_API, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const data = await response.json();
      setResults(data);
      
      // Increment counter on successful analysis
      await incrementCounter();
      
      // Auto-switch to results view
      setActiveTab('analyzer');
    } catch (err) {
      setError(err.message || 'Failed to analyze APK. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFeedback = (isCorrect) => {
    setFeedbackGiven(true);
    // You could log this or send to analytics if needed
    console.log(`User feedback: Detection ${isCorrect ? 'correct' : 'incorrect'}`);
  };

  const formatEvidence = (evidence) => {
    if (!evidence || !Array.isArray(evidence)) return [];
    return evidence.map(item => {
      if (Array.isArray(item) && item.length === 2) {
        return { category: item[0], detail: item[1] };
      }
      return { category: 'Evidence', detail: String(item) };
    });
  };

  const supportedFrameworks = [
    'React Native', 'Flutter', 'Xamarin', 'Cordova', 'Ionic',
    'Unity', 'Unreal Engine', 'Native Android', 'NativeScript'
  ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-lg border-b border-purple-500/20">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileCode className="w-8 h-8 text-purple-400" />
              <h1 className="text-2xl font-bold text-white">APK Framework Classifier</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-black/20 backdrop-blur-lg border-b border-purple-500/10">
        <div className="container mx-auto px-4">
          <div className="flex gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide">
            {['features', 'analyzer', 'about', 'support'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-medium capitalize transition-all flex-shrink-0 ${
                  activeTab === tab
                    ? 'text-white border-b-2 border-purple-400'
                    : 'text-purple-200 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Features Tab */}
        {activeTab === 'features' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-purple-500/20">
              <h2 className="text-3xl font-bold text-white mb-4">What This Tool Does</h2>
              <p className="text-purple-100 text-lg mb-6">
                This tool performs static analysis on Android APK files to detect which cross-platform 
                framework was used to build the application. It uses heuristic-based detection methods 
                to identify framework-specific signatures and patterns.
              </p>
              
              <h3 className="text-xl font-bold text-white mb-3">Supported Frameworks</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
                {supportedFrameworks.map(fw => (
                  <div key={fw} className="bg-purple-500/20 rounded-lg px-4 py-2 border border-purple-500/30">
                    <p className="text-purple-100">{fw}</p>
                  </div>
                ))}
              </div>

              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-yellow-200 mb-1">Disclaimer</h4>
                    <p className="text-yellow-100 text-sm">
                      This is a heuristic-based static analysis tool. Results are based on file structure, 
                      libraries, and code patterns. Accuracy may vary with obfuscated or heavily customized builds.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analyzer Tab */}
        {activeTab === 'analyzer' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Upload Section */}
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-purple-500/20">
              <h2 className="text-2xl font-bold text-white mb-6">Upload APK File</h2>
              
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                  isDragging
                    ? 'border-purple-400 bg-purple-500/20'
                    : 'border-purple-500/30 hover:border-purple-400/50'
                }`}
              >
                <Upload className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <p className="text-white text-lg mb-2">
                  {file ? file.name : 'Drag & drop your APK file here'}
                </p>
                <p className="text-purple-300 text-sm mb-4">or</p>
                <label className="inline-block">
                  <input
                    type="file"
                    accept=".apk"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <span className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg cursor-pointer inline-block transition-colors">
                    Browse Files
                  </span>
                </label>
              </div>

              {error && (
                <div className="mt-4 bg-red-500/20 border border-red-500/30 rounded-lg p-4 flex gap-3">
                  <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <p className="text-red-200">{error}</p>
                </div>
              )}

              <button
                onClick={analyzeAPK}
                disabled={!file || isAnalyzing}
                className="w-full mt-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <Activity className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5" />
                    Analyze APK
                  </>
                )}
              </button>
            </div>

            {/* Results Section */}
            {results && (
              <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-purple-500/20 space-y-6">
                <h2 className="text-2xl font-bold text-white mb-6">Analysis Results</h2>

                {/* Primary Detection */}
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-lg p-6 border border-purple-500/30">
                  <p className="text-purple-200 text-sm mb-2">Detected Framework</p>
                  <p className="text-3xl font-bold text-white">{results.detected_framework}</p>
                  <div className="mt-4 flex items-center gap-4">
                    <div>
                      <p className="text-purple-200 text-sm">Confidence</p>
                      <p className="text-xl font-bold text-white">{(results.confidence_score * 100).toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-purple-200 text-sm">Detection Score</p>
                      <p className="text-xl font-bold text-white">{results.raw_score.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Evidence */}
                {results.evidence && results.evidence.length > 0 && (
                  <div>
                    <h3 className="text-lg font-bold text-white mb-3">Evidence Found</h3>
                    <div className="space-y-2">
                      {formatEvidence(results.evidence).map((ev, idx) => (
                        <div key={idx} className="bg-purple-500/10 rounded-lg p-3 border border-purple-500/20">
                          <p className="text-purple-300 text-sm font-medium">{ev.category}</p>
                          <p className="text-white">{ev.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Alternative Frameworks */}
                {Array.isArray(results.alternative_frameworks) && results.alternative_frameworks.length > 0 && (
                    <div>
                      <h3>Alternative Possibilities</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {results.alternative_frameworks.map((alt, idx) => (
                          <div key={idx} className="...">
                            <p>{alt.framework}</p>
                            <p>{(alt.confidence * 100).toFixed(1)}%</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}


                {/* Obfuscation */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/20">
                    <p className="text-purple-200 text-sm mb-1">Obfuscation Detected</p>
                    <p className="text-xl font-bold text-white">
                      {results.obfuscation?.is_obfuscated === true ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>

                {/* Raw JSON Toggle */}
                <div>
                  <button
                    onClick={() => setShowRawJson(!showRawJson)}
                    className="text-purple-300 hover:text-white transition-colors flex items-center gap-2"
                  >
                    <Info className="w-4 h-4" />
                    {showRawJson ? 'Hide' : 'Show'} Raw JSON
                  </button>
                  {showRawJson && (
                    <pre className="mt-3 bg-black/50 rounded-lg p-4 overflow-auto text-purple-200 text-sm border border-purple-500/20">
                      {JSON.stringify(results, null, 2)}
                    </pre>
                  )}
                </div>

                {/* Feedback Section */}
                {!feedbackGiven ? (
                  <div className="bg-purple-500/10 rounded-lg p-6 border border-purple-500/30">
                    <h3 className="text-lg font-bold text-white mb-4">Is this detection correct?</h3>
                    <div className="flex gap-4">
                      <button
                        onClick={() => handleFeedback(true)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <CheckCircle className="w-5 h-5" />
                        Yes
                      </button>
                      <button
                        onClick={() => handleFeedback(false)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <XCircle className="w-5 h-5" />
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-purple-500/10 rounded-lg p-6 border border-purple-500/30">
                    <h3 className="text-lg font-bold text-white mb-2">Thank you for your feedback!</h3>
                    <p className="text-purple-200 mb-3">
                      If the detection was incorrect, please contact me with the APK file:
                    </p>
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="text-purple-300 hover:text-white underline"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* About Tab */}
        {activeTab === 'about' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-purple-500/20">
              <h2 className="text-3xl font-bold text-white mb-4">About This Project</h2>
              <div className="space-y-4 text-purple-100 text-lg">
                <p>
                  This APK Framework Classifier is a research tool designed to identify which cross-platform 
                  framework was used to develop an Android application through static analysis.
                </p>
                <p>
                  The tool analyzes APK file structures, embedded libraries, resource patterns, and code 
                  signatures to determine the underlying framework. This information can be valuable for 
                  security researchers, developers, and anyone interested in mobile app architecture.
                </p>
                <p>
                  The classification system uses a scoring mechanism that evaluates multiple indicators 
                  and provides confidence levels for its predictions. It can detect both mainstream and 
                  niche frameworks used in Android development.
                </p>
                <h3 className="text-xl font-bold text-white mt-6 mb-2">Research Purpose</h3>
                <p>
                  This tool was developed to advance understanding of mobile app development patterns and 
                  framework adoption in the Android ecosystem. The insights gathered help improve detection 
                  accuracy and contribute to the broader mobile security research community.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Support Tab */}
        {activeTab === 'support' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-purple-500/20">
              <h2 className="text-3xl font-bold text-white mb-4">Support & Contact</h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-white mb-3">Get in Touch</h3>
                  <p className="text-purple-100 text-lg mb-4">
                    If you have questions, feedback, or would like to report incorrect detections, 
                    please reach out via email:
                  </p>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors text-lg"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </div>
                <div className="bg-purple-500/10 rounded-lg p-6 border border-purple-500/30">
                  <h3 className="text-lg font-bold text-white mb-3">Reporting Issues</h3>
                  <p className="text-purple-100">
                    When reporting incorrect detections, please include:
                  </p>
                  <ul className="list-disc list-inside text-purple-100 mt-2 space-y-1">
                    <li>The APK file or app name</li>
                    <li>Expected framework vs. detected framework</li>
                    <li>Any additional context that might help improve detection</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-black/30 backdrop-blur-lg border-t border-purple-500/20 mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-purple-300 space-y-4">
          <p>Haardik Bhagtani</p>

          {totalAnalyzed !== null && (
            <div className="text-purple-300 text-sm">
              <span className="opacity-70">Total analyzed:</span>{' '}
              <span className="font-semibold text-white">
                {totalAnalyzed.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};

export default APKClassifier;