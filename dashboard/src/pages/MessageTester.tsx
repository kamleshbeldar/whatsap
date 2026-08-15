import { useState, useEffect, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, CheckCircle, XCircle, Loader2, Upload, FileSpreadsheet } from 'lucide-react';
import { messageApi, contactApi, leadImportApi, type LeadImportSummary } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useRole } from '../hooks/useRole';
import { useSessionsQuery, useSessionGroupsQuery } from '../hooks/queries';
import { PageHeader } from '../components/PageHeader';
import { inferPhoneColumn, parseCsv } from '../utils/csv';
import './MessageTester.css';

interface ApiResponse {
  success: boolean;
  messageId?: string;
  timestamp: string;
  error?: string;
}

const messageTypes = ['text', 'image', 'video', 'audio', 'document'] as const;

interface PendingLeadImport {
  sourceName: string;
  headers: string[];
  rows: Record<string, string>[];
}

function createClientImportKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `csv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function MessageTester() {
  const { t } = useTranslation();
  useDocumentTitle(t('messageTester.title'));
  const { canWrite } = useRole();
  const { data: allSessions = [], isLoading: loadingSessions } = useSessionsQuery();
  const sessions = allSessions.filter(s => s.status === 'ready');
  const [session, setSession] = useState('');
  const [recipient, setRecipient] = useState('');
  const [recipientType, setRecipientType] = useState<'personal' | 'group'>('personal');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [messageType, setMessageType] = useState<typeof messageTypes[number]>('text');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [pendingLeadImport, setPendingLeadImport] = useState<PendingLeadImport | null>(null);
  const [phoneColumnKey, setPhoneColumnKey] = useState('');
  const [defaultCountryCode, setDefaultCountryCode] = useState('91');
  const [leadImports, setLeadImports] = useState<LeadImportSummary[]>([]);
  const [leadImportLoading, setLeadImportLoading] = useState(false);
  const [leadImportError, setLeadImportError] = useState<string | null>(null);
  const [leadImportNotice, setLeadImportNotice] = useState<string | null>(null);

  const { data: groups = [], isLoading: loadingGroups } = useSessionGroupsQuery(
    session,
    recipientType === 'group',
  );

  useEffect(() => {
    if (sessions.length > 0 && !session) {
      setSession(sessions[0].id);
    }
  }, [sessions, session]);

  useEffect(() => {
    if (groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0].id);
    }
    if (recipientType !== 'group') {
      setSelectedGroup('');
    }
  }, [groups, selectedGroup, recipientType]);

  useEffect(() => {
    if (!session) {
      setLeadImports([]);
      return;
    }

    let active = true;
    setLeadImportLoading(true);
    void leadImportApi
      .list(session)
      .then(imports => {
        if (active) setLeadImports(imports);
      })
      .catch(error => {
        if (active) setLeadImportError(error instanceof Error ? error.message : 'Unable to load import history');
      })
      .finally(() => {
        if (active) setLeadImportLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session]);

  const handleSend = async () => {
    const targetId = recipientType === 'group' ? selectedGroup : recipient;
    if (!session || !targetId) return;
    setIsLoading(true);
    setResponse(null);

    try {
      // For a personal recipient, let the engine resolve the number to its canonical chat id rather
      // than hand-building an engine-specific JID here (#265) — also surfaces unregistered numbers.
      let chatId = targetId;
      if (recipientType !== 'group') {
        const resolved = await contactApi.checkNumber(session, targetId.replace(/[^0-9]/g, ''));
        if (!resolved.exists || !resolved.whatsappId) {
          setResponse({
            success: false,
            timestamp: new Date().toISOString(),
            error: t('messageTester.notOnWhatsApp'),
          });
          return;
        }
        chatId = resolved.whatsappId;
      }

      let result;
      if (messageType === 'text') {
        result = await messageApi.sendText(session, chatId, content);
      } else if (messageType === 'image') {
        result = await messageApi.sendImage(session, chatId, mediaUrl, content);
      } else if (messageType === 'video') {
        result = await messageApi.sendVideo(session, chatId, mediaUrl, content);
      } else if (messageType === 'audio') {
        result = await messageApi.sendAudio(session, chatId, mediaUrl);
      } else {
        result = await messageApi.sendDocument(session, chatId, mediaUrl, content);
      }

      setResponse({
        success: !!result.messageId,
        messageId: result.messageId,
        timestamp: result.timestamp ? new Date(result.timestamp * 1000).toISOString() : new Date().toISOString(),
      });
    } catch (err) {
      setResponse({
        success: false,
        timestamp: new Date().toISOString(),
        error: err instanceof Error ? err.message : t('messageTester.sendFailed'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCsvSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setLeadImportError(null);
    setLeadImportNotice(null);
    try {
      const parsed = parseCsv(await file.text());
      if (parsed.rows.length === 0) throw new Error('CSV has no lead rows');
      if (parsed.rows.length > 500) throw new Error('Import up to 500 rows at a time');
      setPendingLeadImport({ sourceName: file.name, headers: parsed.headers, rows: parsed.rows });
      setPhoneColumnKey(inferPhoneColumn(parsed.headers));
    } catch (error) {
      setPendingLeadImport(null);
      setLeadImportError(error instanceof Error ? error.message : 'Unable to read CSV');
    }
  };

  const handleLeadImport = async () => {
    if (!session || !pendingLeadImport || !canWrite) return;

    setLeadImportLoading(true);
    setLeadImportError(null);
    setLeadImportNotice(null);
    try {
      const saved = await leadImportApi.create(session, {
        clientImportKey: createClientImportKey(),
        sourceName: pendingLeadImport.sourceName,
        headers: pendingLeadImport.headers,
        phoneColumnKey: phoneColumnKey || undefined,
        defaultCountryCode: defaultCountryCode || undefined,
        rows: pendingLeadImport.rows.map(fields => ({ fields })),
      });
      setLeadImports(current => [saved, ...current.filter(item => item.id !== saved.id)]);
      setLeadImportNotice(`${saved.newRows} new, ${saved.duplicateRows} duplicate, ${saved.noPhoneRows} without phone`);
      setPendingLeadImport(null);
    } catch (error) {
      setLeadImportError(error instanceof Error ? error.message : 'Unable to save import');
    } finally {
      setLeadImportLoading(false);
    }
  };

  if (loadingSessions) {
    return (
      <div
        className="message-tester"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}
      >
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <div className="message-tester">
      <PageHeader title={t('messageTester.title')} subtitle={t('messageTester.subtitle')} />

      <div className="tester-panels">
        <div className="compose-panel">
          <h2>{t('messageTester.compose')}</h2>

          <div className="form-group">
            <label>{t('messageTester.session')}</label>
            <select value={session} onChange={e => setSession(e.target.value)}>
              {sessions.length === 0 && <option value="">{t('messageTester.noReadySessions')}</option>}
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.phone || t('messageTester.sessionOptionPhoneNone')})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>{t('messageTester.recipientType')}</label>
            <div className="toggle-group">
              <button
                className={recipientType === 'personal' ? 'active' : ''}
                onClick={() => setRecipientType('personal')}
              >
                {t('messageTester.personal')}
              </button>
              <button className={recipientType === 'group' ? 'active' : ''} onClick={() => setRecipientType('group')}>
                {t('messageTester.group')}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>{recipientType === 'group' ? t('messageTester.selectGroup') : t('messageTester.recipientPhone')}</label>
            {recipientType === 'group' ? (
              <>
                <select
                  value={selectedGroup}
                  onChange={e => setSelectedGroup(e.target.value)}
                  disabled={loadingGroups || groups.length === 0}
                >
                  {loadingGroups && <option value="">{t('messageTester.loadingGroups')}</option>}
                  {!loadingGroups && groups.length === 0 && <option value="">{t('messageTester.noGroupsFound')}</option>}
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <span className="hint">{t('messageTester.selectGroupHint')}</span>
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={recipient}
                  onChange={e => setRecipient(e.target.value)}
                  placeholder="+62812345678"
                />
                <span className="hint">{t('messageTester.phoneHint')}</span>
              </>
            )}
          </div>

          <div className="form-group">
            <label>{t('messageTester.messageType')}</label>
            <div className="toggle-group">
              {messageTypes.map(type => (
                <button
                  key={type}
                  className={messageType === type ? 'active' : ''}
                  onClick={() => setMessageType(type)}
                >
                  {t(`messageTester.types.${type}`)}
                </button>
              ))}
            </div>
          </div>

          {messageType === 'text' ? (
            <div className="form-group">
              <label>{t('messageTester.messageContent')}</label>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={t('messageTester.messagePlaceholder')}
                rows={5}
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label>{t('messageTester.mediaUrl')}</label>
                <input
                  type="text"
                  value={mediaUrl}
                  onChange={e => setMediaUrl(e.target.value)}
                  placeholder="https://example.com/file.jpg"
                />
              </div>
              {messageType !== 'audio' && (
                <div className="form-group">
                  <label>
                    {messageType === 'document' ? t('messageTester.filename') : t('messageTester.caption')} ({t('common.optional')})
                  </label>
                  <input
                    type="text"
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder={messageType === 'document' ? t('messageTester.filenamePlaceholder') : t('messageTester.captionPlaceholder')}
                  />
                </div>
              )}
            </>
          )}

          <button
            className="send-btn"
            onClick={handleSend}
            disabled={!canWrite || isLoading || !session || (recipientType === 'group' ? !selectedGroup : !recipient)}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
            {isLoading ? t('messageTester.sending') : canWrite ? t('messageTester.send') : t('messageTester.viewOnly')}
          </button>
        </div>

        <div className="response-panel">
          <h2>{t('messageTester.responseTitle')}</h2>

          {response ? (
            <>
              <div className={`response-status ${response.success ? 'success' : 'error'}`}>
                {response.success ? (
                  <>
                    <CheckCircle size={20} />
                    <span>{t('messageTester.successLabel')}</span>
                  </>
                ) : (
                  <>
                    <XCircle size={20} />
                    <span>{t('messageTester.failedLabel')}</span>
                  </>
                )}
              </div>

              <div className="response-details">
                <div className="detail-row">
                  <span className="detail-label">{t('messageTester.response.timestamp')}</span>
                  <span className="detail-value">{response.timestamp}</span>
                </div>
                {response.messageId && (
                  <div className="detail-row">
                    <span className="detail-label">{t('messageTester.response.messageId')}</span>
                    <span className="detail-value mono">{response.messageId}</span>
                  </div>
                )}
                {response.error && (
                  <div className="detail-row">
                    <span className="detail-label">{t('messageTester.response.error')}</span>
                    <span className="detail-value" style={{ color: '#DC2626' }}>
                      {response.error}
                    </span>
                  </div>
                )}
              </div>

              <div className="response-json">
                <pre>{JSON.stringify(response, null, 2)}</pre>
              </div>
            </>
          ) : (
            <div className="response-empty">
              <p>{t('messageTester.responseEmpty')}</p>
            </div>
          )}
        </div>
      </div>

      <section className="lead-import-section" aria-labelledby="lead-import-title">
        <div className="lead-import-heading">
          <div>
            <h2 id="lead-import-title">Lead Imports</h2>
            <span>CSV import log</span>
          </div>
          <label className={`csv-import-button ${!canWrite || !session ? 'is-disabled' : ''}`}>
            <Upload size={16} />
            <span>Choose CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvSelection}
              disabled={!canWrite || !session || leadImportLoading}
            />
          </label>
        </div>

        {leadImportError && <div className="lead-import-alert error">{leadImportError}</div>}
        {leadImportNotice && <div className="lead-import-alert success">{leadImportNotice}</div>}

        <div className="lead-import-grid">
          <div className="lead-import-workspace">
            {pendingLeadImport ? (
              <>
                <div className="csv-file-summary">
                  <FileSpreadsheet size={22} />
                  <div>
                    <strong>{pendingLeadImport.sourceName}</strong>
                    <span>{pendingLeadImport.rows.length} rows · {pendingLeadImport.headers.length} columns</span>
                  </div>
                </div>

                <div className="lead-import-controls">
                  <div className="form-group">
                    <label>Phone column</label>
                    <select value={phoneColumnKey} onChange={event => setPhoneColumnKey(event.target.value)}>
                      <option value="">No phone column selected</option>
                      {pendingLeadImport.headers.map(header => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group country-code-input">
                    <label>Default country code</label>
                    <input
                      value={defaultCountryCode}
                      onChange={event => setDefaultCountryCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                      inputMode="numeric"
                      placeholder="91"
                    />
                  </div>
                </div>

                <div className="csv-header-list" title={pendingLeadImport.headers.join(', ')}>
                  {pendingLeadImport.headers.slice(0, 12).map(header => (
                    <span key={header}>{header}</span>
                  ))}
                  {pendingLeadImport.headers.length > 12 && <span>+{pendingLeadImport.headers.length - 12}</span>}
                </div>

                <button className="lead-import-save" onClick={handleLeadImport} disabled={!canWrite || !session || leadImportLoading}>
                  {leadImportLoading ? <Loader2 className="animate-spin" size={17} /> : <Upload size={17} />}
                  Save Import
                </button>
              </>
            ) : (
              <div className="lead-import-empty">Choose a CSV to prepare an import.</div>
            )}
          </div>

          <div className="lead-import-history">
            <div className="lead-import-history-title">
              <h3>Recent Imports</h3>
              {leadImportLoading && !pendingLeadImport && <Loader2 className="animate-spin" size={16} />}
            </div>
            {leadImports.length === 0 ? (
              <div className="lead-import-empty">No CSV imports yet.</div>
            ) : (
              <div className="lead-import-list">
                {leadImports.map(item => (
                  <div className="lead-import-log" key={item.id}>
                    <div>
                      <strong>{item.sourceName || 'CSV import'}</strong>
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="lead-import-counts">
                      <span>{item.totalRows} rows</span>
                      <span>{item.newRows} new</span>
                      <span>{item.duplicateRows} duplicate</span>
                      <span>{item.noPhoneRows} no phone</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
