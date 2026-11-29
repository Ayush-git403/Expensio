import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useWindowSize } from '../hooks/useWindowSize';
import API from '../api/axios';
import { buildFavs, MIN_TIMES } from '../utils/favs';

export default function FavsPage() {
  const { year } = useParams();
  const navigate = useNavigate();
  const { theme, dark } = useTheme();
  const { isMobile } = useWindowSize();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await API.get(`/expenses?year=${year}`);
        setExpenses(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [year]);

  const favs = buildFavs(expenses);
  const yearTotal = expenses.reduce((s, x) => s + x.amount, 0);
  const favsTotal = favs.reduce((s, f) => s + f.total, 0);
  const sharePct = yearTotal ? Math.round((favsTotal / yearTotal) * 100) : 0;
  const maxCount = favs[0]?.count || 1;

  const padding = isMobile ? '16px 14px' : '32px 40px';

  const sectionLabel = {
    fontFamily: 'DM Sans, sans-serif',
    fontSize: 11,
    color: theme.textMuted,
    letterSpacing: '0.08em',
    fontWeight: 500,
    marginBottom: 14
  };

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, transition: 'background 0.3s' }}>
      <div style={{ maxWidth: 860, margin: '0 auto', padding }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              color: theme.textPrimary,
              padding: '8px 16px', borderRadius: 10,
              fontSize: 14, cursor: 'pointer',
              fontFamily: 'DM Sans, sans-serif',
              transition: 'all 0.2s'
            }}
            onMouseOver={ev => ev.currentTarget.style.borderColor = theme.accent}
            onMouseOut={ev => ev.currentTarget.style.borderColor = theme.cardBorder}
          >
            ← Back
          </button>
          <div>
            <h2 style={{
              fontFamily: 'DM Sans, sans-serif',
              fontSize: isMobile ? 22 : 28,
              color: theme.textPrimary, fontWeight: 700,
              letterSpacing: '-0.5px', margin: 0
            }}>
              ⭐ Your Favs
            </h2>
            <p style={{
              fontFamily: 'DM Sans, sans-serif',
              fontSize: 13, color: theme.textMuted,
              marginTop: 4, marginBottom: 0
            }}>
              {year} · items you logged {MIN_TIMES}+ times
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{
            textAlign: 'center', padding: '80px 0',
            fontFamily: 'DM Sans, sans-serif',
            color: theme.textMuted, fontSize: 15
          }}>
            Loading favs...
          </div>
        ) : favs.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '80px 20px',
            fontFamily: 'DM Sans, sans-serif',
            color: theme.textMuted, fontSize: 15, lineHeight: 1.6
          }}>
            No item has been logged {MIN_TIMES}+ times in {year} yet.
          </div>
        ) : (
          <>
            {/* Summary */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)',
              gap: isMobile ? 10 : 14, marginBottom: 24
            }}>
              {[
                { label: 'FAV ITEMS', value: favs.length },
                { label: 'SPENT ON FAVS', value: `₹${favsTotal.toLocaleString('en-IN')}` },
                { label: "SHARE OF YEAR'S SPEND", value: `${sharePct}%` },
                { label: 'MOST FREQUENT', value: `${favs[0].name} ×${favs[0].count}` },
              ].map(c => (
                <div key={c.label} style={{
                  background: theme.cardBg,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 12, padding: '16px 14px', minWidth: 0
                }}>
                  <div style={{
                    fontFamily: 'DM Sans, sans-serif', fontSize: 10,
                    color: theme.textMuted, letterSpacing: '0.08em',
                    fontWeight: 500, marginBottom: 8
                  }}>
                    {c.label}
                  </div>
                  <div style={{
                    fontFamily: 'DM Sans, sans-serif',
                    fontSize: isMobile ? 17 : 20,
                    color: theme.textPrimary, fontWeight: 700,
                    letterSpacing: '-0.5px',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                  }}>
                    {c.value}
                  </div>
                </div>
              ))}
            </div>

            <div style={sectionLabel}>CLICK AN ITEM TO SEE EVERY TIME YOU HAD IT</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {favs.map((fav, i) => (
                <div
                  key={fav.key}
                  onClick={() => navigate(`/favs/${year}/${encodeURIComponent(fav.key)}`)}
                  style={{
                    background: theme.cardBg,
                    border: `1px solid ${theme.cardBorder}`,
                    borderRadius: 14,
                    padding: isMobile ? '14px' : '16px 22px',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseOver={ev => {
                    ev.currentTarget.style.borderColor = theme.accent;
                    ev.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseOut={ev => {
                    ev.currentTarget.style.borderColor = theme.cardBorder;
                    ev.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <div style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between', marginBottom: 12, gap: 12
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <div style={{
                        width: 30, height: 30, borderRadius: '50%',
                        background: i === 0 ? (dark ? '#ffffff' : '#000000') : theme.cardBorder,
                        color: i === 0 ? (dark ? '#000000' : '#ffffff') : theme.textMuted,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 700, flexShrink: 0,
                        fontFamily: 'DM Sans, sans-serif'
                      }}>
                        {i + 1}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontFamily: 'DM Sans, sans-serif',
                          fontSize: 15, fontWeight: 700,
                          color: theme.textPrimary,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }}>
                          {fav.name}
                        </div>
                        <div style={{
                          fontFamily: 'DM Sans, sans-serif',
                          fontSize: 12, color: theme.textMuted, marginTop: 2
                        }}>
                          {fav.count} times · avg ₹{fav.avg.toLocaleString('en-IN')}
                        </div>
                        {fav.variants.length > 1 && (
                          <div style={{
                            fontFamily: 'DM Sans, sans-serif',
                            fontSize: 11, color: theme.textSubtle, marginTop: 3,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                          }}>
                            incl. {fav.variants.slice(0, 3).map(v => v.name).join(', ')}
                            {fav.variants.length > 3 ? ` +${fav.variants.length - 3} more` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                      <div style={{
                        fontFamily: 'DM Sans, sans-serif',
                        fontSize: isMobile ? 16 : 18, fontWeight: 700,
                        color: theme.textPrimary, letterSpacing: '-0.3px'
                      }}>
                        ₹{fav.total.toLocaleString('en-IN')}
                      </div>
                      <span style={{ fontSize: 16, color: theme.textMuted }}>→</span>
                    </div>
                  </div>

                  <div style={{
                    background: dark ? '#2a2a2a' : '#f0f0f0',
                    borderRadius: 99, height: 5, overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${Math.round((fav.count / maxCount) * 100)}%`,
                      height: '100%',
                      background: dark ? '#ffffff' : '#000000',
                      borderRadius: 99, transition: 'width 0.6s ease'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}