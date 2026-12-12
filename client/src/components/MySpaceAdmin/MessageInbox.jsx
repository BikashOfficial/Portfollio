import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import api from '../../services/api';

const receivedAt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MessageInbox() {
  const [query, setQuery] = useState({ search: '', sort: 'newest', page: 1 });
  const [response, setResponse] = useState(null);
  const result = response?.query === query ? response : null;

  useEffect(() => {
    const request = new AbortController();
    api.get('/contact', { params: query, signal: request.signal }).then(({ data }) => {
      if (!Array.isArray(data.messages)) throw new Error('Invalid inbox response');
      if (!request.signal.aborted) setResponse({ query, ...data });
    }).catch(() => {
      if (!request.signal.aborted) setResponse({ query, error: 'Could not load messages. Try refreshing.' });
    });
    return () => request.abort();
  }, [query]);

  function search(event) {
    event.preventDefault();
    const term = new FormData(event.currentTarget).get('search').trim();
    setQuery(current => ({ ...current, search: term, page: 1 }));
  }

  return <div className="message-inbox">
    <div className="message-controls">
      <form onSubmit={search} role="search" aria-label="Search messages">
        <label>Search messages
          <input name="search" type="search" maxLength={120} placeholder="Name, email or message" />
        </label>
        <button className="primary"><Search aria-hidden="true" /> Search</button>
      </form>
      <label>Sort by
        <select value={query.sort} onChange={event => setQuery({ ...query, sort: event.target.value, page: 1 })}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="sender">Sender A–Z</option>
        </select>
      </label>
      <button type="button" onClick={() => setQuery({ ...query, page: 1 })}>
        <RefreshCw aria-hidden="true" /> Refresh
      </button>
    </div>
    {!result && <p role="status">Loading messages…</p>}
    {result?.error && <p role="alert">{result.error}</p>}
    {result?.messages?.length === 0 && <p role="status">
      {query.search ? 'No messages match your search.' : query.page === 1 ? 'No messages yet.' : 'No messages on this page.'}
    </p>}
    {result?.messages?.length > 0 && <ul className="collection message-list" aria-label="Contact messages">
      {result.messages.map(({ _id, name, email, message, createdAt }) => <li key={_id}>
        <div className="message-sender">
          <h2>{name}</h2>
          <a href={'mailto:' + encodeURIComponent(email)}>{email}</a>
        </div>
        <time dateTime={createdAt}>{receivedAt.format(new Date(createdAt))}</time>
        <p>{message}</p>
      </li>)}
    </ul>}
    {result?.messages && (query.page > 1 || result.hasMore) && <div className="message-pages">
      <button type="button" disabled={query.page === 1}
        onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
      <p>Page {query.page}</p>
      <button type="button" disabled={!result.hasMore}
        onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
    </div>}
  </div>;
}
