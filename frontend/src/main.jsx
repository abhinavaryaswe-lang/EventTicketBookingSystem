import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

function getSavedSession() {
  try {
    return JSON.parse(localStorage.getItem('gather-session') || 'null');
  } catch {
    return null;
  }
}

const demoEvents = [
  {
    id: 'evt-2027-001', code: 'GTHR-001', name: 'Sunset Sounds Festival',
    venue: 'Harborfront Grounds · Mumbai', category: 'Music', date: '2027-01-16', time: '4:00 PM',
    price: 1499, seats: 128, art: 'sunset', tag: 'Selling fast', icon: '♫',
  },
  {
    id: 'evt-2027-002', code: 'GTHR-002', name: 'The Makers Market',
    venue: 'The Glasshouse · Bengaluru', category: 'Arts & culture', date: '2027-01-24', time: '11:00 AM',
    price: 450, seats: 86, art: 'market', tag: 'Local favorite', icon: '✳',
  },
  {
    id: 'evt-2027-003', code: 'GTHR-003', name: 'Ideas After Hours',
    venue: 'Indiranagar Social · Bengaluru', category: 'Talks & workshops', date: '2027-02-06', time: '6:30 PM',
    price: 799, seats: 54, art: 'ideas', tag: 'New', icon: '✦',
  },
  {
    id: 'evt-2026-018', code: 'GTHR-018', name: 'City Lights Live',
    venue: 'Phoenix Arena · Pune', category: 'Music', date: '2026-11-22', time: '7:00 PM',
    price: 1199, seats: 0, art: 'lights', tag: 'Past event', icon: '✺',
  },
];

function fromApiEvent(event, index = 0) {
  const [hours, minutes] = event.event_time.split(':').map(Number);
  const displayTime = new Date(1970, 0, 1, hours, minutes).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  const artOptions = ['sunset', 'market', 'ideas', 'lights'];
  return {
    id: event.id,
    code: event.event_code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    date: event.event_date,
    time: displayTime,
    timeValue: event.event_time.slice(0, 5),
    price: Number(event.ticket_price),
    seats: event.seats_available,
    art: artOptions[index % artOptions.length],
    tag: 'Upcoming',
    icon: '✦',
  };
}

const formatDate = (date) => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
}).format(new Date(`${date}T12:00:00`));

function CalendarIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M7.5 3.5v3M16.5 3.5v3M4 9.5h16"/></svg>;
}

function PinIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10.2c0 5.2-7 10.2-7 10.2S5 15.4 5 10.2a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/></svg>;
}

function EventCard({ event, past, isAdmin, onEdit, onDelete, onAddSeats, onBook }) {
  return (
    <article className={`event-card ${past ? 'is-past' : ''}`}>
      <div className={`event-art art-${event.art}`}>
        <div className="art-grid" />
        <span className="category-pill">{event.category}</span>
        <span className="art-symbol" aria-hidden="true">{event.icon}</span>
        <div className="art-caption"><span>GATHER PRESENTS</span><strong>{event.name}</strong></div>
        {past && <div className="past-overlay"><span>EVENT ENDED</span></div>}
      </div>
      <div className="event-body">
        <div className="event-title-row">
          <div><span className="event-code">{event.code} <span>·</span> {event.id}</span><h3>{event.name}</h3></div>
          {!past && (isAdmin ? <div className="admin-event-actions"><button type="button" onClick={() => onEdit(event)}>Edit</button><button type="button" onClick={() => onAddSeats(event)}>Add seats</button><button type="button" className="delete-event-action" onClick={() => onDelete(event)}>Delete</button></div> : <span className="event-tag">{event.tag}</span>)}
        </div>
        <div className="event-meta">
          <div className="meta-line"><CalendarIcon /><span>{formatDate(event.date)} <i>·</i> {event.time}</span></div>
          <div className="meta-line"><PinIcon /><span>{event.venue}</span></div>
        </div>
        <div className="event-footer">
          <div className="price"><strong>₹{event.price.toLocaleString('en-IN')}</strong><span>/ person</span><small>{past ? 'Event has ended' : `${event.seats} seats available`}</small></div>
          <button className={`book-button ${past || event.seats < 1 ? 'disabled' : ''}`} type="button" disabled={past || event.seats < 1} onClick={() => onBook(event)} aria-label={past ? `${event.name} has ended` : event.seats < 1 ? `${event.name} is sold out` : `Book ${event.name}`}>
            {past ? 'Ended' : event.seats < 1 ? 'Sold out' : 'Book tickets'} {!past && event.seats > 0 && <span aria-hidden="true">↗</span>}
          </button>
        </div>
      </div>
    </article>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [activeNav, setActiveNav] = useState('Home');
  const [authMode, setAuthMode] = useState(null);
  const [session, setSession] = useState(getSavedSession);
  const [apiEvents, setApiEvents] = useState(() => getSavedSession()?.token ? [] : null);
  const [eventError, setEventError] = useState('');
  const [eventDialog, setEventDialog] = useState(null);
  const [seatsDialog, setSeatsDialog] = useState(null);
  const [bookingDialog, setBookingDialog] = useState(null);
  const [bookingsDialog, setBookingsDialog] = useState(false);
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [eventBusy, setEventBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('date-asc');
  const events = apiEvents ?? demoEvents;
  const upcoming = apiEvents ? events : events.filter((event) => new Date(`${event.date}T23:59:59`) >= new Date());
  const past = apiEvents ? demoEvents.filter((event) => new Date(`${event.date}T23:59:59`) < new Date()) : events.filter((event) => new Date(`${event.date}T23:59:59`) < new Date());
  const categories = [...new Set([...demoEvents, ...events, ...past].map((event) => event.category))].sort();
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
  const visibleEvents = (activeTab === 'upcoming' ? upcoming : past)
    .filter((event) => categoryFilter === 'all' || event.category === categoryFilter)
    .filter((event) => availabilityFilter === 'all' || event.seats > 0)
    .filter((event) => {
      if (!normalizedSearch) return true;
      const searchableDetails = [
        event.id, event.code, event.name, event.venue, event.category,
        event.date, formatDate(event.date), event.time, event.price, event.seats, event.tag,
      ].join(' ').toLocaleLowerCase();
      return searchableDetails.includes(normalizedSearch);
    })
    .sort((first, second) => {
      if (sortOrder === 'date-desc') return second.date.localeCompare(first.date);
      if (sortOrder === 'price-asc') return first.price - second.price;
      if (sortOrder === 'price-desc') return second.price - first.price;
      if (sortOrder === 'name-asc') return first.name.localeCompare(second.name);
      return first.date.localeCompare(second.date);
    });

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setAvailabilityFilter('all');
    setSortOrder('date-asc');
  };

  useEffect(() => {
    if (!session?.token) return;
    fetch(`${API_BASE_URL}/auth/me/`, { headers: { Authorization: `Token ${session.token}` } })
      .then((response) => {
        if (!response.ok) throw new Error('Your saved login has expired. Please log in again.');
        return response.json();
      })
      .then((user) => {
        const nextSession = { token: session.token, user };
        localStorage.setItem('gather-session', JSON.stringify(nextSession));
        setSession(nextSession);
      })
      .catch(() => {
        localStorage.removeItem('gather-session');
        setSession(null);
      });
    // Session validation runs once when the app loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!session?.token) {
      setApiEvents(null);
      setEventError('');
      return undefined;
    }
    let active = true;
    const query = new URLSearchParams();
    if (searchTerm.trim()) query.set('q', searchTerm.trim());
    if (categoryFilter !== 'all') query.set('category', categoryFilter);
    const route = query.size ? `events/search/?${query.toString()}` : 'events/';
    fetch(`${API_BASE_URL}/${route}`, { headers: { Authorization: `Token ${session.token}` } })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || 'Unable to load events.');
        return result;
      })
      .then((result) => {
        if (active) {
          setApiEvents(result.map(fromApiEvent));
          setEventError('');
        }
      })
      .catch((error) => {
        if (active) {
          setApiEvents([]);
          setEventError(error instanceof TypeError ? 'Could not reach the events API. Check that the backend is running.' : error.message);
        }
      });
    return () => { active = false; };
  }, [session?.token, searchTerm, categoryFilter]);

  const openAuth = (mode) => {
    setAuthError('');
    setAuthMode(mode);
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    const form = new FormData(event.currentTarget);
    const payload = {
      username: form.get('username'),
      password: form.get('password'),
    };
    if (authMode === 'signup') payload.phone_number = form.get('phone_number');
    try {
      const endpoint = authMode === 'signup' ? 'register' : 'login';
      const response = await fetch(`${API_BASE_URL}/auth/${endpoint}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        const message = Object.entries(result).map(([field, details]) => {
          const label = field === 'detail' ? '' : `${field.replaceAll('_', ' ')}: `;
          return `${label}${Array.isArray(details) ? details.join(' ') : details}`;
        }).join(' ');
        throw new Error(message || 'Unable to sign in. Please try again.');
      }
      const nextSession = { token: result.token, user: result.user };
      localStorage.setItem('gather-session', JSON.stringify(nextSession));
      setApiEvents([]);
      setSession(nextSession);
      setAuthMode(null);
    } catch (error) {
      setAuthError(error instanceof TypeError ? 'Could not reach the server. Check that the backend is running.' : error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    if (session?.token) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout/`, { method: 'POST', headers: { Authorization: `Token ${session.token}` } });
      } catch {
        // Clear the local session even when the API is unreachable.
      }
    }
    localStorage.removeItem('gather-session');
    setSession(null);
  };

  const saveEvent = async (formEvent) => {
    formEvent.preventDefault();
    if (!session?.token) return;
    setEventBusy(true);
    setEventError('');
    const fields = new FormData(formEvent.currentTarget);
    const payload = Object.fromEntries(fields.entries());
    const isEdit = Boolean(eventDialog?.event);
    const endpoint = isEdit ? `events/${eventDialog.event.id}/` : 'events/';
    try {
      const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${session.token}` },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        const message = Object.entries(result).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(' ') : value}`).join(' ');
        throw new Error(message || 'Unable to save this event.');
      }
      setEventDialog(null);
      setSearchTerm('');
      setCategoryFilter('all');
      const refreshed = await fetch(`${API_BASE_URL}/events/`, { headers: { Authorization: `Token ${session.token}` } });
      if (refreshed.ok) setApiEvents((await refreshed.json()).map(fromApiEvent));
    } catch (error) {
      setEventError(error instanceof TypeError ? 'Could not reach the events API. Check that the backend is running.' : error.message);
    } finally {
      setEventBusy(false);
    }
  };

  const deleteEvent = async (event) => {
    if (!session?.token || !window.confirm(`Delete “${event.name}”?`)) return;
    setEventError('');
    try {
      const response = await fetch(`${API_BASE_URL}/events/${event.id}/`, { method: 'DELETE', headers: { Authorization: `Token ${session.token}` } });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || 'Unable to delete this event.');
      }
      setApiEvents((current) => (current || []).filter((item) => item.id !== event.id));
    } catch (error) {
      setEventError(error instanceof TypeError ? 'Could not reach the events API. Check that the backend is running.' : error.message);
    }
  };

  const bookEvent = (event) => {
    setBookingMessage('');
    setBookingsError('');
    if (!session?.token) {
      openAuth('login');
      return;
    }
    setBookingDialog({ event, tickets: 1 });
  };

  const submitBooking = async (formEvent) => {
    formEvent.preventDefault();
    if (!session?.token || !bookingDialog) return;
    const tickets = Number(new FormData(formEvent.currentTarget).get('tickets'));
    setEventBusy(true);
    setBookingsError('');
    try {
      const response = await fetch(`${API_BASE_URL}/events/${bookingDialog.event.id}/book/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${session.token}` },
        body: JSON.stringify({ tickets }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Unable to book these tickets.');
      setApiEvents((current) => (current || []).map((event) => event.id === result.event.id ? { ...event, seats: result.event.seats_available } : event));
      setBookingDialog(null);
      setBookingMessage(`Booked ${result.tickets} ticket${result.tickets === 1 ? '' : 's'} for ${result.event.name}.`);
      if (bookingsDialog) await loadMyBookings();
    } catch (error) {
      setBookingsError(error instanceof TypeError ? 'Could not reach the bookings API. Check that the backend is running.' : error.message);
    } finally {
      setEventBusy(false);
    }
  };

  const loadMyBookings = async () => {
    if (!session?.token) return;
    setBookingsLoading(true);
    setBookingsError('');
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/me/`, { headers: { Authorization: `Token ${session.token}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Unable to load your bookings.');
      setMyBookings(result);
    } catch (error) {
      setBookingsError(error instanceof TypeError ? 'Could not reach the bookings API. Check that the backend is running.' : error.message);
    } finally {
      setBookingsLoading(false);
    }
  };

  const openMyBookings = () => {
    setBookingsDialog(true);
    loadMyBookings();
  };

  const cancelBooking = async (booking) => {
    if (!session?.token) return;
    setBookingsError('');
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/${booking.id}/cancel/`, {
        method: 'POST',
        headers: { Authorization: `Token ${session.token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Unable to cancel this booking.');
      setMyBookings((current) => current.map((item) => item.id === result.id ? result : item));
      setApiEvents((current) => (current || []).map((event) => event.id === result.event.id ? { ...event, seats: result.event.seats_available } : event));
    } catch (error) {
      setBookingsError(error instanceof TypeError ? 'Could not reach the bookings API. Check that the backend is running.' : error.message);
    }
  };

  const addSeats = async (formEvent) => {
    formEvent.preventDefault();
    if (!session?.token || !seatsDialog) return;
    const seats = Number(new FormData(formEvent.currentTarget).get('seats'));
    setEventBusy(true);
    setEventError('');
    try {
      const response = await fetch(`${API_BASE_URL}/events/${seatsDialog.id}/add-seats/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${session.token}` },
        body: JSON.stringify({ seats }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Unable to add seats.');
      setApiEvents((current) => (current || []).map((event) => event.id === result.id ? { ...event, seats: result.seats_available } : event));
      setSeatsDialog(null);
    } catch (error) {
      setEventError(error instanceof TypeError ? 'Could not reach the events API. Check that the backend is running.' : error.message);
    } finally {
      setEventBusy(false);
    }
  };

  const navigate = (section) => {
    setActiveNav(section);
    if (section === 'Events') document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell min-h-screen antialiased">
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => navigate('Home')} aria-label="Gather home"><span className="brand-mark">g.</span><span>gather</span></a>
        <nav className="main-nav" aria-label="Main navigation">
          {['Home', 'Events'].map((item) => <button key={item} className={`nav-link ${activeNav === item ? 'active' : ''}`} onClick={() => navigate(item)}>{item}</button>)}
        </nav>
        <div className="auth-actions">{session?.user ? <><button className="my-bookings-button" type="button" onClick={openMyBookings}>My bookings</button><span className="signed-in-user">{session.user.username}</span><button className="login-button" type="button" onClick={logout}>Log out</button></> : <><button className="login-button" type="button" onClick={() => openAuth('login')}>Log in</button><button className="signup-button" type="button" onClick={() => openAuth('signup')}>Sign up <span aria-hidden="true">↗</span></button></>}</div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> GOOD THINGS HAPPEN TOGETHER</div><h1>Make room for<br /><span>something memorable.</span></h1><p>Find the people, places and moments that make a day feel like yours.</p><button className="hero-cta" onClick={() => navigate('Events')}>Explore events <span aria-hidden="true">↓</span></button></div>
          <div className="hero-art" aria-label="Abstract colorful event poster">
            <div className="hero-glow" /><div className="hero-ring ring-one" /><div className="hero-ring ring-two" /><div className="hero-sun" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><span className="hero-art-label">YOUR NEXT STORY<br />STARTS HERE</span><span className="hero-index">01 / 04</span>
          </div>
          <div className="hero-stamp"><span>✳</span><small>FIND YOUR<br />PEOPLE</small></div>
        </section>

        <section id="events" className="events-section">
          <div className="section-heading"><div><div className="eyebrow section-eyebrow">A LITTLE SOMETHING FOR EVERYONE</div><h2>Pick your next <span>good day.</span></h2></div><div className="section-actions">{session?.user?.role === 'admin' && <button className="add-event-button" type="button" onClick={() => setEventDialog({ event: null })}><span aria-hidden="true">＋</span> Add event</button>}<a className="see-all" href="#events" onClick={() => { setActiveTab('upcoming'); setActiveNav('Events'); }}>Browse all events <span aria-hidden="true">↗</span></a></div></div>
          <div className="event-controls"><div className="event-tabs" role="tablist" aria-label="Event dates">
            <button role="tab" aria-selected={activeTab === 'upcoming'} className={activeTab === 'upcoming' ? 'selected' : ''} onClick={() => setActiveTab('upcoming')}>Upcoming <span>{upcoming.length}</span></button>
            <button role="tab" aria-selected={activeTab === 'past'} className={activeTab === 'past' ? 'selected' : ''} onClick={() => setActiveTab('past')}>Past events</button>
          </div><span className="list-note"><span className="live-dot" /> Handpicked for your calendar</span></div>
          {(eventError || bookingMessage) && <div className={`event-api-alert ${bookingMessage ? 'success-alert' : ''}`} role="status">{bookingMessage || eventError}</div>}
          <div className="filter-toolbar">
            <label className="event-search">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/></svg>
              <input type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search name, ID, venue, code…" aria-label="Search events by name, ID, code, venue, category, date, time, price, or seats" />
            </label>
            <label className="filter-select-wrap"><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
            <label className="filter-select-wrap availability-select"><span className="sr-only">Filter by availability</span><select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} aria-label="Filter by ticket availability"><option value="all">Any availability</option><option value="available">Seats available</option></select></label>
            <label className="filter-select-wrap sort-select"><span className="sr-only">Sort events</span><select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} aria-label="Sort events"><option value="date-asc">Date: soonest</option><option value="date-desc">Date: latest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name-asc">Name: A to Z</option></select></label>
          </div>
          <div className="result-summary" aria-live="polite"><span>{visibleEvents.length} {visibleEvents.length === 1 ? 'event' : 'events'} found</span>{(searchTerm || categoryFilter !== 'all' || availabilityFilter !== 'all' || sortOrder !== 'date-asc') && <button type="button" onClick={clearFilters}>Clear filters</button>}</div>
          {visibleEvents.length > 0 ? <div className="event-grid">{visibleEvents.map((event) => <EventCard key={event.id} event={event} past={activeTab === 'past'} isAdmin={session?.user?.role === 'admin' && Boolean(apiEvents)} onEdit={(selected) => setEventDialog({ event: selected })} onDelete={deleteEvent} onAddSeats={setSeatsDialog} onBook={bookEvent} />)}</div> : <div className="empty-results"><span className="empty-icon">⌕</span><h3>No events match those filters</h3><p>Try another search or clear your filters to see all {activeTab} events.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
        </section>
      </main>
      <footer><a className="brand footer-brand" href="#home"><span className="brand-mark">g.</span><span>gather</span></a><span>Show up for the good stuff.</span><span>© Gather 2026</span></footer>
      {authMode && <div className="auth-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthMode(null); }}>
        <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <button className="auth-close" type="button" onClick={() => setAuthMode(null)} aria-label="Close">×</button>
          <span className="auth-brand-mark">g.</span>
          <div className="eyebrow auth-eyebrow">GOOD THINGS HAPPEN TOGETHER</div>
          <h2 id="auth-title">{authMode === 'signup' ? 'Join the good stuff.' : 'Welcome back.'}</h2>
          <p>{authMode === 'signup' ? 'Create your Gather account to get started.' : 'Log in to your Gather account.'}</p>
          <form className="auth-form" onSubmit={submitAuth}>
            <label>Username<input name="username" type="text" autoComplete="username" required maxLength="150" /></label>
            {authMode === 'signup' && <label>Phone number<input name="phone_number" type="tel" autoComplete="tel" required maxLength="20" /></label>}
            <label>Password<input name="password" type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} required minLength="8" /></label>
            {authError && <div className="auth-error" role="alert">{authError}</div>}
            <button className="auth-submit" type="submit" disabled={authLoading}>{authLoading ? 'Please wait…' : authMode === 'signup' ? 'Create account' : 'Log in'}</button>
          </form>
          <div className="auth-switch">{authMode === 'signup' ? 'Already have an account?' : 'New to Gather?'} <button type="button" onClick={() => openAuth(authMode === 'signup' ? 'login' : 'signup')}>{authMode === 'signup' ? 'Log in' : 'Sign up'}</button></div>
        </section>
      </div>}
      {eventDialog && <div className="auth-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !eventBusy) setEventDialog(null); }}>
        <section className="auth-dialog event-dialog" role="dialog" aria-modal="true" aria-labelledby="event-dialog-title">
          <button className="auth-close" type="button" onClick={() => setEventDialog(null)} aria-label="Close" disabled={eventBusy}>×</button>
          <div className="eyebrow auth-eyebrow">ADMIN EVENT MANAGEMENT</div>
          <h2 id="event-dialog-title">{eventDialog.event ? 'Edit event details' : 'Add a new event'}</h2>
          <p>{eventDialog.event ? 'Update the event information below.' : 'Add an upcoming event to the Gather calendar.'}</p>
          <form className="auth-form event-form" onSubmit={saveEvent}>
            <label>Event code<input name="event_code" required maxLength="40" defaultValue={eventDialog.event?.code || ''} /></label>
            <label>Event name<input name="name" required maxLength="200" defaultValue={eventDialog.event?.name || ''} /></label>
            <label>Venue<input name="venue" required maxLength="250" defaultValue={eventDialog.event?.venue || ''} /></label>
            <label>Category<select name="category" required defaultValue={eventDialog.event?.category || ''}><option value="" disabled>Select a category</option><option value="concert">concert</option><option value="conference">conference</option><option value="sports">sports</option><option value="theatre">theatre</option></select></label>
            <div className="event-form-row"><label>Date<input name="event_date" type="date" required defaultValue={eventDialog.event?.date || ''} /></label><label>Time<input name="event_time" type="time" required defaultValue={eventDialog.event?.timeValue || ''} /></label></div>
            <div className="event-form-row"><label>Ticket price (₹)<input name="ticket_price" type="number" min="0" step="0.01" required defaultValue={eventDialog.event?.price ?? ''} /></label><label>Seats available<input name="seats_available" type="number" min="0" step="1" required defaultValue={eventDialog.event?.seats ?? ''} /></label></div>
            {eventError && <div className="auth-error" role="alert">{eventError}</div>}
            <button className="auth-submit" type="submit" disabled={eventBusy}>{eventBusy ? 'Saving…' : eventDialog.event ? 'Save changes' : 'Add event'}</button>
          </form>
        </section>
      </div>}
      {bookingDialog && <div className="auth-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !eventBusy) setBookingDialog(null); }}>
        <section className="auth-dialog booking-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-dialog-title">
          <button className="auth-close" type="button" onClick={() => setBookingDialog(null)} aria-label="Close" disabled={eventBusy}>×</button>
          <div className="eyebrow auth-eyebrow">RESERVE YOUR SPOT</div>
          <h2 id="booking-dialog-title">{bookingDialog.event.name}</h2>
          <p>{formatDate(bookingDialog.event.date)} · {bookingDialog.event.time} · {bookingDialog.event.seats} seats left</p>
          <form className="auth-form" onSubmit={submitBooking}>
            <label>Number of tickets<input name="tickets" type="number" min="1" max={bookingDialog.event.seats} step="1" required defaultValue="1" /></label>
            {bookingsError && <div className="auth-error" role="alert">{bookingsError}</div>}
            <button className="auth-submit" type="submit" disabled={eventBusy}>{eventBusy ? 'Booking…' : 'Confirm booking'}</button>
          </form>
        </section>
      </div>}
      {bookingsDialog && <div className="auth-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setBookingsDialog(false); }}>
        <section className="auth-dialog bookings-dialog" role="dialog" aria-modal="true" aria-labelledby="my-bookings-title">
          <button className="auth-close" type="button" onClick={() => setBookingsDialog(false)} aria-label="Close">×</button>
          <div className="eyebrow auth-eyebrow">YOUR GATHER PLANS</div>
          <h2 id="my-bookings-title">My bookings</h2>
          <p>Your tickets and booking status.</p>
          {bookingsError && <div className="auth-error bookings-error" role="alert">{bookingsError}</div>}
          {bookingsLoading ? <div className="booking-empty">Loading your bookings…</div> : myBookings.length ? <div className="booking-list">{myBookings.map((booking) => <article className="booking-item" key={booking.id}>
            <div className="booking-item-heading"><div><strong>{booking.event.name}</strong><small>{booking.event.event_code} · {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}</small></div><span className={`booking-status ${booking.status}`}>{booking.status}</span></div>
            <div className="booking-item-meta">{formatDate(booking.event.event_date)} · {booking.event.event_time.slice(0, 5)} · ₹{Number(booking.event.ticket_price).toLocaleString('en-IN')} each</div>
            {booking.status === 'booked' && <button className="cancel-booking-button" type="button" onClick={() => cancelBooking(booking)}>Cancel booking</button>}
          </article>)}</div> : <div className="booking-empty">You don’t have any bookings yet.</div>}
        </section>
      </div>}
      {seatsDialog && <div className="auth-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !eventBusy) setSeatsDialog(null); }}>
        <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="add-seats-title">
          <button className="auth-close" type="button" onClick={() => setSeatsDialog(null)} aria-label="Close" disabled={eventBusy}>×</button>
          <div className="eyebrow auth-eyebrow">ADMIN EVENT MANAGEMENT</div>
          <h2 id="add-seats-title">Add seats</h2>
          <p>{seatsDialog.name} · currently {seatsDialog.seats} available</p>
          <form className="auth-form" onSubmit={addSeats}>
            <label>Seats to add<input name="seats" type="number" min="1" step="1" required autoFocus /></label>
            {eventError && <div className="auth-error" role="alert">{eventError}</div>}
            <button className="auth-submit" type="submit" disabled={eventBusy}>{eventBusy ? 'Adding…' : 'Add seats'}</button>
          </form>
        </section>
      </div>}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
