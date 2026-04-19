import { useEffect, useState } from 'react';
import api from '../api/axios.js';

export function useMetrics() {
  const [summary, setSummary] = useState(null);
  const [heatmap, setHeatmap] = useState({});
  const [bySubject, setBySubject] = useState([]);
  const [overTime, setOverTime] = useState([]);
  const [diffTrend, setDiffTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const year = new Date().getFullYear();
    Promise.all([
      api.get('/metrics/summary'),
      api.get(`/metrics/heatmap?year=${year}`),
      api.get('/metrics/by-subject'),
      api.get('/metrics/over-time?days=30'),
      api.get('/metrics/difficulty-trend'),
    ])
      .then(([s, h, b, o, d]) => {
        setSummary(s.data);
        setHeatmap(h.data.heatmap);
        setBySubject(b.data.bySubject);
        setOverTime(o.data.overTime);
        setDiffTrend(d.data.difficultyTrend);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { summary, heatmap, bySubject, overTime, diffTrend, loading, error };
}
