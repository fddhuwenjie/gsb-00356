import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Home from '@/pages/Home';
import { FullscreenPresentation } from '@/components/Presentation/FullscreenPresentation';
import { SpeakerView } from '@/components/Presentation/SpeakerView';
import { WatchView } from '@/components/Presentation/WatchView';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/present/:sessionId?" element={<FullscreenPresentation />} />
        <Route path="/speaker" element={<SpeakerView />} />
        <Route path="/watch/:sessionId" element={<WatchView />} />
      </Routes>
    </Router>
  );
}
