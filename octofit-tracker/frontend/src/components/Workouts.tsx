import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Workout {
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
}

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        setLoading(true);
        const data = await getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com');
        setSuggestions(data.suggestions);
        setError(null);
      } catch (err) {
        setError('Unable to load workout suggestions');
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    };

    loadWorkouts();
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {!loading && !error && suggestions.length > 0 && (
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Focus</th>
                  <th>Minutes</th>
                  <th>Difficulty</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((workout, index) => (
                  <tr key={index}>
                    <td>{workout.title}</td>
                    <td>{workout.focus}</td>
                    <td>{workout.minutes}</td>
                    <td>{workout.difficulty}</td>
                    <td>{workout.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
