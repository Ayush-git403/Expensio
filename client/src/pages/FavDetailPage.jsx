import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useWindowSize } from '../hooks/useWindowSize';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import API from '../api/axios';
import { groupFor, groupLabel, groupVariants, normalizeName } from '../utils/favs';

const MONTHS_FULL = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function FavDetailPage() {
  const { year, item } = useParams();
  const navigate = useNavigate();
  const { theme, dark } = useTheme();
  const { isMobile } = useWindowSize();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const key = (item || '').toLowerCase();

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

  // All entries in this group, oldest first.
  // The ▲/▼ price change compares with the previous purchase of the SAME name
  // (so "Veg Biryani" is never compared with "Chicken Biryani").
  const lastPrice = {};
  const matches = expenses
    .filter(exp => groupFor(exp.name).key === key)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(exp => {
      const nk = normalizeName(exp.name);
      const delta = lastPrice[nk] !== undefined ? exp.amount - lastPrice[nk] : 0;
      lastPrice[nk] = exp.amount;
      return { ...exp, delta };
    });

  const displayName = matches.length ? groupLabel(matches) : item;
  const variants = groupVariants(matches);
  const showNames = variants.length > 1;

  const count = matches.length;
  const total = matches.reduce((s, x) => s + x.amount, 0);
  const avg = count ? Math.round(total / count) : 0;
  const prices = matches.map(x => x.amount);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 0;

  // Month-wise data (dates are stored as UTC midnight, so use UTC getters)
  const timesPerMonth = Array(12).fill(0);
  const spentPerMonth = Array(12).fill(0);
  const byMonth = {};
  matches.forEach(exp => {
    const m = new Date(exp.date).getUTCMonth();
    timesPerMonth[m] += 1;
    spentPerMonth[m] += exp.amount;
    if (!byMonth[m]) byMonth[m] = [];
    byMonth[m].push(exp);
  });
  const monthKeys = Object.keys(byMonth).map(Number).sort((a, b) => a - b);

  const chartData = SHORT.map((m, i) => ({
    month: m,
    times: timesPerMonth[i],
    spent: spentPerMonth[i]
  }));

  const padding = isMobile ? '16px 14px' : '32px 40px';
  const priceRange = minPrice === maxPrice
    ? `₹${minPrice.toLocaleString('en-IN')}`
    : `₹${minPrice.toLocaleString('en-IN')} – ₹${maxPrice.toLocaleString('en-IN')}`;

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
            onClick={() => navigate(`/favs/${year}`)}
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
          <div style={{ minWidth: 0 }}>
            <h2 style={{
              fontFamily: 'DM Sans, sans-serif',
              fontSize: isMobile ? 22 : 28,
              color: theme.textPrimary, fontWeight: 700,
              letterSpacing: '-0.5px', margin: 0,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
            }}>
              {displayName}
            </h2>
            <p style={{
              fontFamily: 'DM Sans, sans-serif',
              fontSize: 13, color: theme.textMuted,
              marginTop: 4, marginBottom: 0
            }}>
              {year} · {count} time{count === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{
            textAlign: 'center', padding: '80px 0',
            fontFamily: 'DM Sans, sans-serif',
            color: theme.textMuted, fontSize: 15
          }}>
            Loading...
          </div>
        ) : count === 0 ? (
          <div style={{
            textAlign: 'center', padding: '80px 0',
            fontFamily: 'DM Sans, sans-serif',
            color: theme.textMuted, fontSize: 15
          }}>
            No "{item}" entries in {year}
          </div>
        ) : (
          <>
            {/* Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)',
              gap: isMobile ? 10 : 14, marginBottom: 24
            }}>
              {[
                { label: 'TIMES', value: count },
                { label: 'TOTAL SPENT', value: `₹${total.toLocaleString('en-IN')}` },
                { label: 'AVERAGE PRICE', value: `₹${avg.toLocaleString('en-IN')}` },
                { label: 'PRICE RANGE', value: priceRange },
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

            {/* Variants */}
            {showNames && (
              <div style={{ marginBottom: 24 }}>
                <div style={sectionLabel}>VARIANTS</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {variants.map(v => (
                    <span key={v.name} style={{
                      fontFamily: 'DM Sans, sans-serif',
                      fontSize: 12, fontWeight: 500,
                      color: theme.textPrimary,
                      background: theme.cardBg,
                      border: `1px solid ${theme.cardBorder}`,
                      borderRadius: 99, padding: '5px 12px'
                    }}>
                      {v.name} <span style={{ color: theme.textMuted }}>×{v.count}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Month-wise chart */}
            <div style={{
              background: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              borderRadius: 14,
              padding: isMobile ? '16px 14px' : '22px 24px',
              marginBottom: 24
            }}>
              <div style={{ ...sectionLabel, marginBottom: 16 }}>
                TIMES PER MONTH — {displayName.toUpperCase()} — {year}
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={dark ? '#2a2a2a' : '#f0f0f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: theme.textMuted, fontSize: 10, fontFamily: 'DM Sans, sans-serif' }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: theme.textMuted, fontSize: 10, fontFamily: 'DM Sans, sans-serif' }}
                    axisLine={false} tickLine={false}
                  />
                  <Tooltip
                    formatter={(v, n, p) => [
                      `${v}× · ₹${p.payload.spent.toLocaleString('en-IN')}`,
                      displayName
                    ]}
                    contentStyle={{
                      background: theme.cardBg,
                      border: `1px solid ${theme.cardBorder}`,
                      borderRadius: 8, fontSize: 12,
                      color: theme.textPrimary,
                      fontFamily: 'DM Sans, sans-serif'
                    }}
                    cursor={{ fill: dark ? '#222' : '#f5f5f5' }}
                  />
                  <Bar
                    dataKey="times"
                    fill={dark ? '#ffffff' : '#000000'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Every entry, grouped by month */}
            <div style={sectionLabel}>EVERY TIME — BY MONTH</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {monthKeys.map(m => (
                <div key={m} style={{
                  background: theme.cardBg,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 14, overflow: 'hidden'
                }}>
                  {/* Month header */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: isMobile ? '12px 14px' : '14px 20px',
                    borderBottom: `1px solid ${theme.cardBorder}`,
                    background: dark ? '#222222' : '#fafafa'
                  }}>
                    <div style={{
                      fontFamily: 'DM Sans, sans-serif',
                      fontSize: 14, fontWeight: 700, color: theme.textPrimary
                    }}>
                      {MONTHS_FULL[m]}
                    </div>
                    <div style={{
                      fontFamily: 'DM Sans, sans-serif',
                      fontSize: 12, color: theme.textMuted
                    }}>
                      {byMonth[m].length}× · ₹{spentPerMonth[m].toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Entries */}
                  {byMonth[m].map((exp, i) => (
                    <div key={exp._id} style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', gap: 12,
                      padding: isMobile ? '12px 14px' : '12px 20px',
                      borderBottom: i < byMonth[m].length - 1
                        ? `1px solid ${theme.cardBorder}`
                        : 'none'
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{
                          fontFamily: 'DM Sans, sans-serif',
                          fontSize: 14, fontWeight: 600, color: theme.textPrimary
                        }}>
                          {new Date(exp.date).toLocaleDateString('en-IN', {
                            weekday: 'short', day: 'numeric', month: 'short',
                            timeZone: 'UTC'
                          })}
                        </div>
                        {(showNames || exp.note) && (
                          <div style={{
                            fontFamily: 'DM Sans, sans-serif',
                            fontSize: 11, color: theme.textMuted, marginTop: 2,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                          }}>
                            {showNames ? exp.name : ''}
                            {showNames && exp.note ? ' · ' : ''}
                            {exp.note}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        {exp.delta !== 0 && (
                          <span style={{
                            fontFamily: 'DM Sans, sans-serif',
                            fontSize: 11, fontWeight: 600,
                            color: exp.delta > 0 ? theme.highlight : '#3a9a5a'
                          }}>
                            {exp.delta > 0 ? '▲' : '▼'} ₹{Math.abs(exp.delta)}
                          </span>
                        )}
                        <span style={{
                          fontFamily: 'DM Sans, sans-serif',
                          fontSize: 16, fontWeight: 700,
                          color: theme.textPrimary, letterSpacing: '-0.3px'
                        }}>
                          ₹{exp.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}