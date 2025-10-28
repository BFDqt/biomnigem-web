import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from './hooks/useChat';
import ChatWindow from './components/ChatWindow';
import SessionList from './components/SessionList';
// import FeedbackButton from './components/FeedbackButton'; // Temporarily hidden
import './lib/i18n'; // Initialize i18n

function App() {
  const { t, i18n } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language);

  const {
    sessions,
    currentSession,
    createSession,
    deleteSession,
    setCurrentSession,
    renameSession,
    clearAllSessions,
  } = useChat();

  // Don't auto-create session - let user create manually

  const handleLanguageChange = () => {
    const newLang = currentLanguage === 'en' ? 'zh' : 'en';
    i18n.changeLanguage(newLang);
    setCurrentLanguage(newLang);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="app h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`
        transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'w-80' : 'w-0'}
        bg-white border-r border-gray-200 flex flex-col
        ${sidebarOpen ? '' : 'overflow-hidden'}
      `}>
        {sidebarOpen && (
          <>
            {/* Sidebar Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-800">
                    {t('app.title')}
                  </h1>
                  <p className="text-sm text-gray-600">
                    {t('app.subtitle')}
                  </p>
                </div>
                <button
                  onClick={toggleSidebar}
                  className="p-2 text-gray-500 hover:text-gray-700 rounded-md"
                  aria-label={t('ui.closeSidebar')}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              </div>

              {/* Language switcher */}
              <button
                onClick={handleLanguageChange}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
                aria-label={t('language.switch')}
              >
                <span>🌐</span>
                <span>{currentLanguage === 'en' ? t('language.chinese') : t('language.english')}</span>
              </button>
            </div>

            {/* Session List */}
            <SessionList
              sessions={sessions}
              currentSessionId={currentSession?.id || null}
              onSessionSelect={setCurrentSession}
              onSessionRename={renameSession}
              onSessionDelete={deleteSession}
              onNewSession={createSession}
              onClearAll={clearAllSessions}
              className="flex-1"
            />
          </>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {!sidebarOpen && (
                <button
                  onClick={toggleSidebar}
                  className="p-2 text-gray-500 hover:text-gray-700 rounded-md"
                  aria-label={t('ui.openSidebar')}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              )}
              
              {!sidebarOpen && (
                <div>
                  <h1 className="text-lg font-semibold text-gray-800">
                    {t('app.title')}
                  </h1>
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              {/* API Status Indicator */}
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{t('ui.ready')}</span>
              </div>

              {/* Language switcher (when sidebar is closed) */}
              {!sidebarOpen && (
                <button
                  onClick={handleLanguageChange}
                  className="p-2 text-gray-500 hover:text-gray-700 rounded-md"
                  aria-label={t('language.switch')}
                  title={t('language.switch')}
                >
                  🌐
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Chat Window */}
        <ChatWindow className="flex-1" />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Feedback Button - Temporarily Hidden */}
      {/* <FeedbackButton /> */}
    </div>
  );
}

export default App;