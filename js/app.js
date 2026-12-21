/**
 * TOEIC WRITING TASK 01 - INTERACTIVE APPLICATION CONTROLLER
 * Presented by Miss Nguyet - TOEIC 2026
 */

// Application State
const state = {
    currentTab: 'home',
    currentChapterId: 1,
    currentTestId: 1,
    studentName: localStorage.getItem('toeic_student_name') || 'Học Viên',
    studentClass: localStorage.getItem('toeic_student_class') || '',
    theme: localStorage.getItem('toeic_writing_theme') || 'dark', // Dark mode default as flagship
    unscrambleIndex: 0,
    unscrambleWordsSelected: [],
    unscrambleScore: 0,
    exam: {
        active: false,
        testId: 1,
        currentQuestionIndex: 0,
        answers: ["", "", "", "", ""],
        timeLeft: 480, // 8 minutes = 480 seconds
        timerInterval: null
    }
};

// DOM Ready Initialization
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initProfile();
    initNavigation();
    if (window.ProgressManager) {
        window.ProgressManager.init();
    }
    renderView('home');
});

// Theme Toggle (Default Dark Galaxy Theme)
function initTheme() {
    if (state.theme === 'light') {
        document.body.classList.add('light-theme');
        updateThemeBtnText('BẬT ĐÈN', 'fa-sun');
    } else {
        document.body.classList.remove('light-theme');
        updateThemeBtnText('TẮT ĐÈN', 'fa-moon');
    }

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', toggleTheme);
    }
}

function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    state.theme = isLight ? 'light' : 'dark';
    localStorage.setItem('toeic_writing_theme', state.theme);
    updateThemeBtnText(isLight ? 'BẬT ĐÈN' : 'TẮT ĐÈN', isLight ? 'fa-sun' : 'fa-moon');
}

function updateThemeBtnText(text, iconClass) {
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');
    if (themeIcon) themeIcon.className = `fa-solid ${iconClass}`;
    if (themeText) themeText.textContent = text;
}

// Google Form Auto-reporting Submitter
function submitStudentNameToGoogleForm(fullName) {
    const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSdBYSjnvRG1YtyOUu8I6ONHzhPnWBcP_UNDvgfEEe6rY6uu-A/formResponse";
    const entryId = "entry.388968236";
    const reportValue = (fullName || '').trim();
    if (!reportValue) return;
    
    try {
        const iframe = document.createElement('iframe');
        iframe.name = 'hidden_google_form_iframe';
        iframe.style.display = 'none';
        document.body.appendChild(iframe);
        
        const form = document.createElement('form');
        form.action = formUrl;
        form.method = 'POST';
        form.target = 'hidden_google_form_iframe';
        
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = entryId;
        input.value = reportValue;
        
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
        
        setTimeout(() => {
            if (form.parentNode) document.body.removeChild(form);
            if (iframe.parentNode) document.body.removeChild(iframe);
        }, 1500);
    } catch (e) {
        console.warn('Google Form submit log:', e);
    }
}

// Student Profile & Login Overlay Handling
const ALLOWED_STUDENT_CLASSES = ['TOEIC', 'TOEIC2026'];

function normalizeAccountName(str) {
    return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function isTeacherAccountName(name) {
    const norm = normalizeAccountName(name);
    if (!norm) return false;
    return norm === 'ptmn' ||
        norm === 'gv' ||
        norm === 'giao vien' ||
        norm === 'teacher' ||
        norm === 'co nguyet' ||
        norm === 'miss nguyet' ||
        norm === 'ms nguyet' ||
        norm === 'nguyet pham' ||
        norm === 'pham thi minh nguyet' ||
        norm === 'pham minh nguyet' ||
        norm === 'minh nguyet' ||
        norm === 'missnguyet2026' ||
        norm === 'ptmn2026' ||
        norm === 'que anh' ||
        norm.includes('ptmn');
}

function validateClassCode(name, rawClass) {
    const cls = String(rawClass || '').replace(/\s+/g, '').trim().toUpperCase();
    if (!cls) return { ok: false, classCode: '', isTeacher: false, error: 'Vui lòng nhập mã lớp học!' };
    const isTeacher = isTeacherAccountName(name);
    if (isTeacher && cls === 'GV') return { ok: true, classCode: 'GV', isTeacher: true, error: '' };
    if (!isTeacher && ALLOWED_STUDENT_CLASSES.includes(cls)) return { ok: true, classCode: cls, isTeacher: false, error: '' };
    return { ok: false, classCode: cls, isTeacher: false, error: 'Mã lớp không đúng! Vui lòng kiểm tra và nhập đúng mã lớp Miss Nguyệt đã cấp.' };
}

function initProfile() {
    const nameEntryOverlay = document.getElementById('nameEntryOverlay');
    const studentNameInput = document.getElementById('studentNameInput');
    const inputBoxContainer = document.getElementById('inputBoxContainer');
    const nameInputError = document.getElementById('nameInputError');
    const studentClassInput = document.getElementById('studentClassInput');
    const classBoxContainer = document.getElementById('classBoxContainer');
    const classInputError = document.getElementById('classInputError');
    const startLearningBtn = document.getElementById('startLearningBtn');
    const sidebarProfileBox = document.getElementById('sidebarProfileBox');
    const sidebarStudentRole = document.getElementById('sidebarStudentRole');
    const sidebarStudentName = document.getElementById('sidebarStudentName');
    const profileAvatar = document.getElementById('profileAvatar');
    const changeNameBtn = document.getElementById('changeNameBtn');

    function updateSidebarProfile(name, classCode, isTeacher) {
        if (!sidebarProfileBox) return;
        sidebarProfileBox.style.display = 'flex';
        sidebarStudentName.textContent = name;
        if (sidebarStudentRole) {
            sidebarStudentRole.textContent = isTeacher ? 'Giáo viên • GV' : `Học viên • ${classCode}`;
        }
        profileAvatar.textContent = name.trim().charAt(0).toUpperCase();
    }

    function checkStudentName() {
        const savedName = localStorage.getItem('toeic_student_name');
        const savedClass = localStorage.getItem('toeic_student_class');
        const hasValidName = savedName && savedName.trim() !== '' && savedName !== 'Học Viên';
        const classCheck = hasValidName ? validateClassCode(savedName, savedClass) : { ok: false };

        if (!hasValidName || !classCheck.ok) {
            if (hasValidName && studentNameInput && !studentNameInput.value) {
                studentNameInput.value = savedName;
            }
            if (nameEntryOverlay) {
                nameEntryOverlay.style.display = 'flex';
                nameEntryOverlay.style.opacity = '1';
            }
            if (sidebarProfileBox) sidebarProfileBox.style.display = 'none';
        } else {
            state.studentName = savedName;
            state.studentClass = classCheck.classCode;
            if (nameEntryOverlay) nameEntryOverlay.style.display = 'none';
            updateSidebarProfile(savedName, classCheck.classCode, classCheck.isTeacher);
        }
    }

    if (startLearningBtn && studentNameInput) {
        const handleStart = () => {
            const name = studentNameInput.value.trim();
            
            if (!name) {
                if (nameInputError) nameInputError.style.display = 'block';
                if (inputBoxContainer) inputBoxContainer.style.borderColor = '#ef4444';
                studentNameInput.focus();
                return;
            }
            if (nameInputError) nameInputError.style.display = 'none';
            if (inputBoxContainer) inputBoxContainer.style.borderColor = '#0284c7';

            const classCheck = validateClassCode(name, studentClassInput ? studentClassInput.value : '');
            if (!classCheck.ok) {
                if (classInputError) {
                    classInputError.textContent = classCheck.error;
                    classInputError.style.display = 'block';
                }
                if (classBoxContainer) classBoxContainer.style.borderColor = '#ef4444';
                if (studentClassInput) studentClassInput.focus();
                return;
            }

            state.studentName = name;
            state.studentClass = classCheck.classCode;
            localStorage.setItem('toeic_student_name', name);
            localStorage.setItem('toeic_student_class', classCheck.classCode);
            localStorage.setItem('studentClass', classCheck.classCode);
            try {
                sessionStorage.setItem('studentName', name);
                sessionStorage.setItem('studentClass', classCheck.classCode);
            } catch (_) {}
            if (window.ProgressManager) {
                window.ProgressManager.data.studentName = name;
                window.ProgressManager.save(true);
            }

            // Report to Miss Nguyet's Google Form (skip teacher account)
            if (!classCheck.isTeacher) {
                submitStudentNameToGoogleForm(name);
            }

            if (classInputError) classInputError.style.display = 'none';
            if (classBoxContainer) classBoxContainer.style.borderColor = '#0284c7';
            
            if (nameEntryOverlay) {
                nameEntryOverlay.style.opacity = '0';
                setTimeout(() => {
                    nameEntryOverlay.style.display = 'none';
                }, 350);
            }

            updateSidebarProfile(name, classCheck.classCode, classCheck.isTeacher);

            showToast(`Chào mừng ${name} đến với TOEIC WRITING!`, 'success');
        };

        startLearningBtn.addEventListener('click', handleStart);

        studentNameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (studentClassInput && !studentClassInput.value.trim()) {
                    studentClassInput.focus();
                } else {
                    handleStart();
                }
            }
        });

        studentNameInput.addEventListener('input', () => {
            if (studentNameInput.value.trim().length > 0) {
                if (nameInputError) nameInputError.style.display = 'none';
                if (inputBoxContainer) inputBoxContainer.style.borderColor = '#0284c7';
            }
        });

        if (studentClassInput) {
            studentClassInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    handleStart();
                }
            });

            studentClassInput.addEventListener('input', () => {
                if (classInputError) classInputError.style.display = 'none';
                if (classBoxContainer) classBoxContainer.style.borderColor = '#0284c7';
            });
        }
    }

    if (changeNameBtn) {
        changeNameBtn.addEventListener('click', () => {
            const currentName = localStorage.getItem('toeic_student_name') || '';
            const currentClass = localStorage.getItem('toeic_student_class') || '';
            if (studentNameInput) studentNameInput.value = currentName === 'Học Viên' ? '' : currentName;
            if (studentClassInput) studentClassInput.value = currentClass;
            if (nameInputError) nameInputError.style.display = 'none';
            if (inputBoxContainer) inputBoxContainer.style.borderColor = '#0284c7';
            if (classInputError) classInputError.style.display = 'none';
            if (classBoxContainer) classBoxContainer.style.borderColor = '#0284c7';
            
            if (nameEntryOverlay) {
                nameEntryOverlay.style.display = 'flex';
                setTimeout(() => {
                    nameEntryOverlay.style.opacity = '1';
                }, 10);
            }
            if (studentNameInput) studentNameInput.focus();
        });
    }

    // Run initial name check
    checkStudentName();
}


// Navigation & Sidebar
function initNavigation() {
    const sidebar = document.getElementById('sidebar');
    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
    const toggleIcon = document.getElementById('toggleIcon');

    if (menuToggleBtn && sidebar) {
        menuToggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }

    if (toggleSidebarBtn && sidebar) {
        toggleSidebarBtn.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            if (toggleIcon) {
                toggleIcon.className = sidebar.classList.contains('collapsed') 
                    ? 'fa-solid fa-angles-right' 
                    : 'fa-solid fa-angles-left';
            }
        });
    }

    // Sidebar items click
    document.querySelectorAll('.nav-item, .submenu-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (item.classList.contains('locked-item') || item.getAttribute('data-locked') === 'true') {
                e.preventDefault();
                e.stopPropagation();
                const title = item.getAttribute('data-title') || 'Chuyên mục này';
                showLockedAlert(title);
                return;
            }

            const navTarget = item.getAttribute('data-nav');
            const chapterId = item.getAttribute('data-chapter');
            const testId = item.getAttribute('data-test');

            // Remove active classes
            document.querySelectorAll('.nav-item, .submenu-item').forEach(el => el.classList.remove('active'));
            item.classList.add('active');

            if (navTarget === 'home') {
                renderView('home');
            } else if (navTarget === 'overview') {
                renderView('overview');
            } else if (navTarget === 'unscramble') {
                renderView('unscramble');
            } else if (navTarget === 'upgrader') {
                renderView('upgrader');
            } else if (chapterId) {
                state.currentChapterId = parseInt(chapterId);
                renderView('chapter', state.currentChapterId);
            } else if (testId) {
                state.currentTestId = parseInt(testId);
                renderView('test', state.currentTestId);
            }

            if (window.innerWidth <= 1024 && sidebar) {
                sidebar.classList.remove('open');
            }
        });
    });
}

// Toast notification for locked sections
function showLockedAlert(title = 'Chuyên mục này') {
    showToast(`🔒 ${title} hiện đang tạm khoá. Hiện tại hệ thống mở học tập tại CHỦ ĐIỂM 01 & 02!`, 'warning');
}

function showToast(message, type = 'warning') {
    let container = document.getElementById('appToastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'appToastContainer';
        container.className = 'app-toast-container';
        document.body.appendChild(container);
    }

    let iconHtml = '<i class="fa-solid fa-triangle-exclamation" style="color: #f59e0b; font-size: 1.15rem; flex-shrink: 0;"></i>';
    if (type === 'success') {
        iconHtml = '<i class="fa-solid fa-circle-check" style="color: #10b981; font-size: 1.15rem; flex-shrink: 0;"></i>';
    } else if (type === 'lock' || message.includes('🔒')) {
        iconHtml = '<i class="fa-solid fa-lock" style="color: #f59e0b; font-size: 1.15rem; flex-shrink: 0;"></i>';
    } else if (type === 'info') {
        iconHtml = '<i class="fa-solid fa-circle-info" style="color: #00f2fe; font-size: 1.15rem; flex-shrink: 0;"></i>';
    }

    const toast = document.createElement('div');
    toast.className = `app-toast ${type}`;
    toast.innerHTML = `
        ${iconHtml}
        <div style="flex: 1; font-size: 0.95rem; line-height: 1.5; color: #fff;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
    }, 3200);
}

// Main View Router
function renderView(viewName, param = null) {
    const contentArea = document.getElementById('mainContentArea');
    if (!contentArea) return;

    // Check if view is valid
    if (viewName === 'chapter' && ![1, 2, 3, 4, 5, 6, 7].includes(param)) {
        showLockedAlert(`Chủ điểm 0${param}`);
        return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Sync sidebar active state
    document.querySelectorAll('.nav-item, .submenu-item').forEach(el => el.classList.remove('active'));
    if (viewName === 'home') {
        const homeBtn = document.getElementById('navHomeBtn');
        if (homeBtn) homeBtn.classList.add('active');
    } else if (viewName === 'overview') {
        const ovBtn = document.querySelector('.submenu-item[data-nav="overview"]');
        if (ovBtn) ovBtn.classList.add('active');
    } else if (viewName === 'chapter') {
        const chapBtn = document.querySelector(`.submenu-item[data-chapter="${param}"]`);
        if (chapBtn) chapBtn.classList.add('active');
    }

    if (viewName === 'home') {
        contentArea.innerHTML = getHomeHTML();
    } else if (viewName === 'overview') {
        contentArea.innerHTML = getOverviewHTML();
    } else if (viewName === 'chapter') {
        state.activeLessonId = null; // Only show cards initially!
        const chapter = GRAMMAR_CHAPTERS.find(c => c.id === param) || GRAMMAR_CHAPTERS[0];
        contentArea.innerHTML = getChapterHTML(chapter);
    } else if (viewName === 'unscramble') {
        contentArea.innerHTML = getUnscrambleHTML();
        initUnscrambleGame();
    } else if (viewName === 'upgrader') {
        contentArea.innerHTML = getUpgraderHTML();
    } else if (viewName === 'test') {
        const test = ETS_MOCK_TESTS.find(t => t.testId === param) || ETS_MOCK_TESTS[0];
        contentArea.innerHTML = getTestSimulatorHTML(test);
        initTestSimulator(test);
    }

    // Auto-restore any saved drafts into visible textareas
    if (window.ProgressManager) {
        window.ProgressManager.restoreAllVisibleInputs();
    }
}

// ==========================================
// 1. HOME VIEW
// ==========================================
function getHomeHTML() {
    return `
        <div class="glass-panel welcome-card" style="padding: 40px; margin-bottom: 30px;">
            <div class="welcome-hero">
                <div class="badge-tag ets-badge mb-2"><i class="fa-solid fa-sparkles"></i> TOEIC WRITING COMPREHENSIVE COURSE • ETS 2026</div>
                <h1 class="welcome-title" style="font-size: 2.2rem; font-family: var(--font-heading); margin-bottom: 12px;">TOEIC WRITING MASTERCLASS</h1>
                <p class="welcome-subtitle" style="font-size: 1.05rem; line-height: 1.75; color: var(--text-secondary); max-width: 880px; margin-bottom: 24px;">
                    Chào mừng bạn đến với hệ thống học tập tương tác <strong>TOEIC WRITING</strong> cùng Miss Nguyệt.
                    Hệ thống bao gồm trọn vẹn cả hai phần thi: <strong>PART 01 (Viết câu theo tranh)</strong> và <strong>PART 02 (Viết email phản hồi)</strong>, kết hợp phương pháp khảo thí chuẩn quốc tế từ <strong>ETS & IIG Việt Nam</strong> giúp bạn tự tin bứt phá điểm số tối đa!
                </p>
            </div>
            
            <div class="welcome-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 26px 0;">
                <div class="stat-card" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-color); border-radius: 16px; padding: 22px; text-align: center;">
                    <div class="stat-value" style="font-size: 2.2rem; font-weight: 800; color: var(--color-cyan); font-family: var(--font-heading);">07</div>
                    <div class="stat-label" style="font-size: 0.9rem; color: var(--text-muted); margin-top: 4px;">Chủ Điểm Trọng Tâm</div>
                </div>
                <div class="stat-card" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-color); border-radius: 16px; padding: 22px; text-align: center;">
                    <div class="stat-value" style="font-size: 2.2rem; font-weight: 800; color: var(--color-purple); font-family: var(--font-heading);">22</div>
                    <div class="stat-label" style="font-size: 0.9rem; color: var(--text-muted); margin-top: 4px;">Đề Thi Thực Chiến Part 02</div>
                </div>
                <div class="stat-card" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-color); border-radius: 16px; padding: 22px; text-align: center;">
                    <div class="stat-value" style="font-size: 2.2rem; font-weight: 800; color: var(--color-success); font-family: var(--font-heading);">75+</div>
                    <div class="stat-label" style="font-size: 0.9rem; color: var(--text-muted); margin-top: 4px;">Tranh & Email Thực Tế</div>
                </div>
                <div class="stat-card" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-color); border-radius: 16px; padding: 22px; text-align: center;">
                    <div class="stat-value" style="font-size: 2.2rem; font-weight: 800; color: var(--color-gold); font-family: var(--font-heading);">250+</div>
                    <div class="stat-label" style="font-size: 0.9rem; color: var(--text-muted); margin-top: 4px;">Câu & Email Mẫu Chuẩn Score 3-4</div>
                </div>
            </div>
            
            <div class="cta-group" style="display: flex; gap: 14px; flex-wrap: wrap; margin-top: 20px;">
                <button class="btn btn-primary" onclick="renderView('overview')" style="background: linear-gradient(135deg, var(--color-cyan), var(--color-purple)); color: white; border: none; padding: 13px 26px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-landmark"></i> TỔNG QUAN IIG / ETS
                </button>
                <button class="btn btn-secondary" onclick="renderView('chapter', 1)" style="background: rgba(0, 242, 254, 0.15); color: var(--color-cyan); border: 1px solid var(--color-cyan); padding: 13px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-image"></i> HỌC PART 01 (TRANH)
                </button>
                <button class="btn btn-secondary" onclick="renderView('chapter', 4)" style="background: rgba(245, 158, 11, 0.15); color: var(--color-gold); border: 1px solid var(--color-gold); padding: 13px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-envelope-open-text"></i> HỌC PART 02 (EMAIL)
                </button>
                <button class="btn btn-secondary" onclick="renderView('chapter', 7)" style="background: rgba(168, 85, 247, 0.18); color: #c084fc; border: 1px solid #a855f7; padding: 13px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-laptop-code"></i> 22 ĐỀ THI PART 02 THỰC CHIẾN
                </button>
            </div>
        </div>

        <!-- PART 01 SECTION -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 35px 0 18px;">
            <h2 style="font-size: 1.55rem; color: var(--text-primary); font-family: var(--font-heading); margin: 0;">
                <i class="fa-solid fa-image" style="color: var(--color-cyan);"></i> PART 01 • VIẾT CÂU THEO TRANH (Questions 1 - 5)
            </h2>
            <span class="badge-tag" style="background: rgba(0, 242, 254, 0.15); color: var(--color-cyan); font-weight: 800;">3 CHỦ ĐIỂM</span>
        </div>

        <div class="patterns-grid" style="grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 20px; margin-bottom: 35px;">
            <div class="pattern-card highlight-card" onclick="renderView('chapter', 1)" style="cursor: pointer; border-color: var(--color-cyan); box-shadow: 0 0 25px rgba(0, 242, 254, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-cyan);">CHỦ ĐIỂM 01</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-cyan);">Thành Phần Câu Cơ Bản</div>
                <div class="pattern-desc">5 bài học chuyên sâu: Chủ ngữ (S), Động từ (V), Tân ngữ (O), Bổ ngữ (C), Trạng ngữ (M) kèm 50 tranh thực hành và 150 câu mẫu.</div>
            </div>

            <div class="pattern-card highlight-card" onclick="renderView('chapter', 2)" style="cursor: pointer; border-color: var(--color-purple); box-shadow: 0 0 25px rgba(123, 97, 255, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-purple);">CHỦ ĐIỂM 02</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-purple);">Cấu Trúc Mô Tả Tranh Cơ Bản</div>
                <div class="pattern-desc">14 cấu trúc cốt lõi (7 cấu trúc tả người, 7 cấu trúc tả vật) kèm 20 tranh thực hành chuẩn đề thi ETS và 60 câu mẫu có từ khóa.</div>
            </div>

            <div class="pattern-card highlight-card" onclick="renderView('chapter', 3)" style="cursor: pointer; border-color: var(--color-gold); box-shadow: 0 0 25px rgba(245, 158, 11, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-gold);">CHỦ ĐIỂM 03</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-gold);">Cấu Trúc Mô Tả Tranh Nâng Cao</div>
                <div class="pattern-desc">Kỹ thuật nâng cấp S-V-O, danh từ & trạng thái vật, cấu trúc câu phức với liên từ và 5 bẫy trừ điểm cấm kỵ của ETS.</div>
            </div>
        </div>

        <!-- PART 02 SECTION -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 35px 0 18px;">
            <h2 style="font-size: 1.55rem; color: var(--text-primary); font-family: var(--font-heading); margin: 0;">
                <i class="fa-solid fa-envelope-open-text" style="color: var(--color-gold);"></i> PART 02 • VIẾT EMAIL PHẢN HỒI (Questions 6 - 7)
            </h2>
            <span class="badge-tag" style="background: rgba(245, 158, 11, 0.15); color: var(--color-gold); font-weight: 800;">3 CHỦ ĐIỂM</span>
        </div>

        <div class="patterns-grid" style="grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 20px;">
            <div class="pattern-card highlight-card" onclick="renderView('chapter', 4)" style="cursor: pointer; border-color: var(--color-cyan); box-shadow: 0 0 25px rgba(0, 242, 254, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-cyan);">CHỦ ĐIỂM 01 (PART 2)</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-cyan);">Tổng Quan & Kỹ Thuật Header</div>
                <div class="pattern-desc">Quy chế 10 phút/email, 3 tiêu chí chấm điểm ETS, 6 chủ đề văn phòng cốt lõi và kỹ thuật bóc tách Header với 3 Case Study thực tế.</div>
            </div>

            <div class="pattern-card highlight-card" onclick="renderView('chapter', 5)" style="cursor: pointer; border-color: var(--color-purple); box-shadow: 0 0 25px rgba(123, 97, 255, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-purple);">CHỦ ĐIỂM 02 (PART 2)</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-purple);">5 Dạng Yêu Cầu Cốt Lõi</div>
                <div class="pattern-desc">Chiến thuật giải quyết 5 dạng nhiệm vụ: Đặt câu hỏi, Đưa ra yêu cầu thông tin, Cung cấp thông tin, Nêu sự cố và Đề xuất giải pháp.</div>
            </div>

            <div class="pattern-card highlight-card" onclick="renderView('chapter', 6)" style="cursor: pointer; border-color: var(--color-gold); box-shadow: 0 0 25px rgba(245, 158, 11, 0.12);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div class="pattern-num" style="color: var(--color-gold);">CHỦ ĐIỂM 03 (PART 2)</div>
                    <span class="badge-tag" style="background: rgba(16, 185, 129, 0.18); color: #10b981; font-weight: 800; font-size: 0.75rem;"><i class="fa-solid fa-circle-check"></i> ĐANG MỞ</span>
                </div>
                <div class="pattern-formula" style="font-size: 1.25rem; color: var(--color-gold);">Khung Email Chuẩn & Bài Mẫu</div>
                <div class="pattern-desc">Khung 5 phần chuẩn mực, ma trận đối chiếu Formal vs. Less Formal và 4 bài mẫu điểm tối đa phân tích chi tiết từng câu.</div>
            </div>
        </div>
    `;
}

// ==========================================
// 2. OVERVIEW VIEW
// ==========================================
function getOverviewHTML() {
    let sectionsHTML = OVERVIEW_DATA.sections.map(sec => `
        <div class="glass-panel mb-4" style="padding: 36px 40px; margin-bottom: 26px;">
            <div class="overview-header" style="display: flex; align-items: center; gap: 14px; margin-bottom: 20px;">
                <i class="${sec.icon}" style="font-size: 1.5rem; color: var(--color-cyan);"></i>
                <h2 style="font-family: var(--font-heading); font-size: 1.6rem; color: var(--text-primary);">${sec.title}</h2>
            </div>
            ${sec.content}
        </div>
    `).join('');

    return `
        <div class="overview-container">
            <div class="glass-panel mb-4" style="padding: 36px 40px; margin-bottom: 26px;">
                <div class="badge-tag ets-badge mb-2"><i class="fa-solid fa-award"></i> TỔNG QUAN KHẢO THÍ CHÍNH THỨC</div>
                <h1 style="font-family: var(--font-heading); font-size: 2.1rem; color: var(--text-primary); margin-bottom: 10px;">TOEIC WRITING TASK 01 (ETS & IIG)</h1>
                <p style="font-size: 1.05rem; line-height: 1.75; color: var(--text-secondary); margin-bottom: 0;">Nắm chắc toàn bộ quy cách đề thi, thang điểm chấm 0 - 3 điểm/câu, 3 tiêu chí cốt lõi và chiến lược quản lý 8:00 phút làm bài đỉnh cao.</p>
            </div>
            ${sectionsHTML}
        </div>
    `;
}

// ==========================================
// 3. GRAMMAR CHAPTER VIEW WITH INTERACTIVE COMPONENT TABS
// ==========================================
const COMPONENT_TABS_META = {
    // PART 01 - Chủ điểm 01: Thành phần câu cơ bản
    "1-1": { title: "CHỦ NGỮ", subtitle: "(SUBJECT)", icon: "fa-solid fa-user", theme: "tab-theme-subject" },
    "1-2": { title: "ĐỘNG TỪ", subtitle: "(VERB)", icon: "fa-solid fa-bolt", theme: "tab-theme-verb" },
    "1-3": { title: "TÂN NGỮ", subtitle: "(OBJECT)", icon: "fa-solid fa-bullseye", theme: "tab-theme-object" },
    "1-4": { title: "BỔ NGỮ", subtitle: "(COMPLEMENT)", icon: "fa-solid fa-wand-magic-sparkles", theme: "tab-theme-complement" },
    "1-5": { title: "TRẠNG NGỮ", subtitle: "(ADVERB)", icon: "fa-solid fa-stopwatch", theme: "tab-theme-modifier" },

    // PART 01 - Chủ điểm 02: Cấu trúc mô tả tranh cơ bản
    "2-1": { title: "TRANH TẢ NGƯỜI", subtitle: "(PEOPLE)", icon: "fa-solid fa-person-walking", theme: "tab-theme-subject" },
    "2-2": { title: "TRANH TẢ VẬT", subtitle: "(OBJECTS & SCENES)", icon: "fa-solid fa-cube", theme: "tab-theme-object" },

    // PART 01 - Chủ điểm 03: Cấu trúc mô tả tranh nâng cao
    "3-1": { title: "NÂNG CẤP S - V - O", subtitle: "(LEVEL 8 - 9)", icon: "fa-solid fa-rocket", theme: "tab-theme-subject" },
    "3-2": { title: "CÂU PHỨC LIÊN TỪ", subtitle: "(WHEN / BECAUSE)", icon: "fa-solid fa-diagram-project", theme: "tab-theme-verb" },
    "3-3": { title: "CHECKLIST BẪY ETS", subtitle: "(DOS & DON'TS)", icon: "fa-solid fa-shield-halved", theme: "tab-theme-modifier" },
    "3-4": { title: "BÀI LUYỆN TẬP", subtitle: "(10 CÂU TẠI LỚP)", icon: "fa-solid fa-pen-to-square", theme: "tab-theme-object" },
    "3-5": { title: "BÀI TẬP VỀ NHÀ", subtitle: "(10 CÂU THỰC CHIẾN ETS)", icon: "fa-solid fa-house-laptop", theme: "tab-theme-gold" },

    // PART 02 - Chủ điểm 01: Tổng quan, Tiêu chí & Header
    "4-1": { title: "TIÊU CHÍ CHẤM THI", subtitle: "(SCORING CRITERIA)", icon: "fa-solid fa-award", theme: "tab-theme-subject" },
    "4-2": { title: "6 CHỦ ĐỀ THƯỜNG GẶP", subtitle: "(COMMON TOPICS)", icon: "fa-solid fa-folder-tree", theme: "tab-theme-verb" },
    "4-3": { title: "KỸ THUẬT ĐỌC HEADER", subtitle: "(HEADER BREAKDOWN)", icon: "fa-solid fa-magnifying-glass", theme: "tab-theme-modifier" },

    // PART 02 - Chủ điểm 02: 5 Dạng yêu cầu cốt lõi
    "5-1": { title: "ASK QUESTIONS", subtitle: "(1. ĐẶT CÂU HỎI)", icon: "fa-solid fa-circle-question", theme: "tab-theme-subject" },
    "5-2": { title: "MAKE REQUESTS", subtitle: "(2. ĐƯA YÊU CẦU)", icon: "fa-solid fa-hand-holding-hand", theme: "tab-theme-verb" },
    "5-3": { title: "GIVE INFORMATION", subtitle: "(3. CUNG CẤP THÔNG TIN)", icon: "fa-solid fa-circle-info", theme: "tab-theme-object" },
    "5-4": { title: "EXPLAIN PROBLEMS", subtitle: "(4. SỰ CỐ & KHIẾU NẠI)", icon: "fa-solid fa-triangle-exclamation", theme: "tab-theme-modifier" },
    "5-5": { title: "MAKE SUGGESTIONS", subtitle: "(5. ĐƯA ĐỀ XUẤT)", icon: "fa-solid fa-lightbulb", theme: "tab-theme-gold" },

    // PART 02 - Chủ điểm 03: Khung Email chuẩn & Bài mẫu
    "6-1": { title: "KHUNG 5 PHẦN EMAIL", subtitle: "(EMAIL FRAMEWORK)", icon: "fa-solid fa-envelope-open-text", theme: "tab-theme-subject" },
    "6-2": { title: "FORMAL VS. LESS FORMAL", subtitle: "(PHONG CÁCH SONG SONG)", icon: "fa-solid fa-scale-balanced", theme: "tab-theme-verb" },
    "6-3": { title: "BÀI MẪU & CASE STUDY", subtitle: "(4 SAMPLE RESPONSES)", icon: "fa-solid fa-file-signature", theme: "tab-theme-gold" },
    "6-4": { title: "LUYỆN VIẾT THỰC CHIẾN", subtitle: "(EMAIL WRITING LAB)", icon: "fa-solid fa-laptop-code", theme: "tab-theme-gold" },

    // PART 02 - Chủ điểm 04: Ngân hàng 22 Đề thi Thực chiến
    "7-1": { title: "CUSTOMER & TECH", subtitle: "(6 ĐỀ HỖ TRỢ KỸ THUẬT)", icon: "fa-solid fa-headset", theme: "tab-theme-subject" },
    "7-2": { title: "WORKPLACE & HR", subtitle: "(6 ĐỀ NỘI BỘ DOANH NGHIỆP)", icon: "fa-solid fa-briefcase", theme: "tab-theme-verb" },
    "7-3": { title: "FACILITIES & FEEDBACK", subtitle: "(5 ĐỀ KHẢO SÁT & ĐỊA ĐIỂM)", icon: "fa-solid fa-comments", theme: "tab-theme-modifier" },
    "7-4": { title: "HOSPITALITY & SERVICES", subtitle: "(5 ĐỀ KHÁCH SẠN & DỊCH VỤ)", icon: "fa-solid fa-hotel", theme: "tab-theme-gold" }
};

function getChapterHTML(chapter) {
    const count = chapter.lessons.length;
    let gridClass = 'component-tabs-grid';
    if (count === 5) gridClass += ' component-tabs-grid-5';
    else if (count === 4) gridClass += ' component-tabs-grid-4';

    let tabsHTML = `
        <div class="${gridClass}">
            ${chapter.lessons.map(lesson => {
                const meta = COMPONENT_TABS_META[lesson.lessonId] || { 
                    title: lesson.title, 
                    subtitle: '', 
                    icon: 'fa-solid fa-bookmark', 
                    theme: 'tab-theme-subject' 
                };
                const isActive = lesson.lessonId === state.activeLessonId ? 'active' : '';
                return `
                    <div class="component-tab-card ${meta.theme} ${isActive}" onclick="toggleLessonView('${lesson.lessonId}')">
                        <div class="tab-icon-circle">
                            <i class="${meta.icon}"></i>
                        </div>
                        <div class="tab-title-group">
                            <div class="tab-title">${meta.title}</div>
                            <div class="tab-subtitle">${meta.subtitle}</div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;

    let lessonsHTML = chapter.lessons.map(lesson => {
        let lessonContentHTML = '';
        if (lesson.sections && lesson.sections.length > 0) {
            const subTabsHTML = `
                <div class="sub-tabs-container" id="subtabs-${lesson.lessonId}">
                    ${lesson.sections.map((sec, sIdx) => `
                        <button class="sub-tab-btn ${sIdx === 0 ? 'active' : ''}" data-lesson="${lesson.lessonId}" data-key="${sec.key}" onclick="switchSubSection('${lesson.lessonId}', '${sec.key}')">
                            <i class="${sec.icon || 'fa-solid fa-book'}"></i> ${sec.tabTitle || sec.title}
                        </button>
                    `).join('')}
                </div>
            `;
            const subPanesHTML = lesson.sections.map((sec, sIdx) => `
                <div id="subpane-${lesson.lessonId}-${sec.key}" class="sub-section-pane ${sIdx === 0 ? 'active' : ''}">
                    ${sec.content}
                </div>
            `).join('');

            lessonContentHTML = `
                <div class="lesson-inner-container">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 1px dashed var(--border-color);">
                        <div style="font-family: var(--font-heading); font-size: 1.45rem; font-weight: 800; color: var(--color-cyan);">
                            <i class="fa-solid fa-book-open-reader"></i> ${lesson.title}
                        </div>
                        <button class="btn-back-to-hub" onclick="closeLessonView()"><i class="fa-solid fa-angles-up"></i> Thu gọn</button>
                    </div>
                    ${subTabsHTML}
                    <div class="sub-panes-container">
                        ${subPanesHTML}
                    </div>
                </div>
            `;
        } else {
            lessonContentHTML = `
                <div class="lesson-section mb-4">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 14px; border-bottom: 1px dashed var(--border-color);">
                        <div style="font-family: var(--font-heading); font-size: 1.45rem; font-weight: 800; color: var(--color-cyan);">
                            <i class="fa-solid fa-book-open-reader"></i> ${lesson.title}
                        </div>
                        <button class="btn-back-to-hub" onclick="closeLessonView()"><i class="fa-solid fa-angles-up"></i> Thu gọn</button>
                    </div>
                    ${lesson.content || ''}
                </div>
            `;
        }

        return `
            <div id="pane-${lesson.lessonId}" class="lesson-pane ${lesson.lessonId === state.activeLessonId ? 'active' : ''}">
                ${lessonContentHTML}
            </div>
        `;
    }).join('');

    return `
        <div class="glass-panel" style="padding: 40px; margin-bottom: 30px;">
            <div class="badge-tag ets-badge mb-2">${chapter.badge}</div>
            <h1 style="font-family: var(--font-heading); font-size: 2rem; margin-bottom: 24px; color: var(--text-primary);">${chapter.title}</h1>
            <hr style="border: none; border-top: 1px solid var(--border-color); margin-bottom: 24px;">
            ${tabsHTML}
            <div id="lessonPanesContainer">
                ${lessonsHTML}
            </div>
        </div>
    `;
}

window.toggleLessonView = function(lessonId) {
    if (state.activeLessonId === lessonId) {
        closeLessonView();
    } else {
        switchLesson(lessonId);
    }
};

window.closeLessonView = function() {
    state.activeLessonId = null;
    document.querySelectorAll('.component-tab-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelectorAll('.lesson-pane').forEach(pane => {
        pane.classList.remove('active');
    });
};

window.switchLesson = function(lessonId) {
    state.activeLessonId = lessonId;
    
    // Update active tab card
    document.querySelectorAll('.component-tab-card').forEach(card => {
        card.classList.remove('active');
    });
    
    // Find the matching card
    const targetCard = Array.from(document.querySelectorAll('.component-tab-card')).find(c => {
        return c.getAttribute('onclick') && c.getAttribute('onclick').includes(lessonId);
    });
    if (targetCard) targetCard.classList.add('active');

    // Update active pane
    document.querySelectorAll('.lesson-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    const targetPane = document.getElementById(`pane-${lessonId}`);
    if (targetPane) {
        targetPane.classList.add('active');
        // Smoothly scroll to the opened lesson
        setTimeout(() => {
            targetPane.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    if (window.ProgressManager) {
        window.ProgressManager.restoreAllVisibleInputs();
    }
};

window.switchSubSection = function(lessonId, key) {
    // Update subtab buttons
    const subtabsContainer = document.getElementById(`subtabs-${lessonId}`);
    if (subtabsContainer) {
        subtabsContainer.querySelectorAll('.sub-tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-key') === key) {
                btn.classList.add('active');
            }
        });
    }

    // Update subpanes
    const lessonPane = document.getElementById(`pane-${lessonId}`);
    if (lessonPane) {
        lessonPane.querySelectorAll('.sub-section-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        const targetSubpane = document.getElementById(`subpane-${lessonId}-${key}`);
        if (targetSubpane) {
            targetSubpane.classList.add('active');
        }
    }

    if (window.ProgressManager) {
        window.ProgressManager.restoreAllVisibleInputs();
    }
};

window.switchStructure = function(lessonId, targetIndex) {
    const container = document.getElementById(`struct-viewer-${lessonId}`);
    if (!container) return;

    const cards = container.querySelectorAll('.structure-card-pane');
    const tabs = container.querySelectorAll('.struct-pill-btn');
    const total = cards.length;
    if (total === 0) return;

    let idx = parseInt(targetIndex, 10);
    if (isNaN(idx)) idx = 0;
    if (idx < 0) idx = 0;
    if (idx >= total) idx = total - 1;

    // Update pill buttons
    tabs.forEach((tab, i) => {
        if (i === idx) {
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
        } else {
            tab.classList.remove('active');
            tab.setAttribute('aria-selected', 'false');
        }
    });

    // Update structure cards (only ONE active at a time)
    cards.forEach((card, i) => {
        if (i === idx) {
            card.classList.add('active');
            card.style.display = 'block';
        } else {
            card.classList.remove('active');
            card.style.display = 'none';
        }
    });

    // Update counter
    const counter = container.querySelector('.struct-step-indicator');
    if (counter) {
        counter.textContent = `Cấu trúc ${idx + 1} / ${total}`;
    }

    // Update prev / next buttons
    const prevBtn = container.querySelector('.struct-btn-prev');
    const nextBtn = container.querySelector('.struct-btn-next');
    if (prevBtn) {
        prevBtn.disabled = (idx === 0);
        prevBtn.setAttribute('onclick', `switchStructure('${lessonId}', ${idx - 1})`);
    }
    if (nextBtn) {
        nextBtn.disabled = (idx === total - 1);
        nextBtn.setAttribute('onclick', `switchStructure('${lessonId}', ${idx + 1})`);
    }
};

window.checkPracticeSentence = function(lessonId, qIdx, k1, k2) {
    const input = document.getElementById(`prac-input-${lessonId}-${qIdx}`);
    const resultBox = document.getElementById(`prac-result-${lessonId}-${qIdx}`);
    const scoreBadge = document.getElementById(`prac-score-${lessonId}-${qIdx}`);
    const msgBox = document.getElementById(`prac-msg-${lessonId}-${qIdx}`);
    const modelsBox = document.getElementById(`prac-models-${lessonId}-${qIdx}`);
    if (!input || !resultBox) return;

    const userText = input.value.trim();
    if (!userText) {
        alert("Vui lòng nhập câu của bạn trước khi kiểm tra!");
        input.focus();
        return;
    }

    const res = evaluateSingleSentence(userText, { keywords: [k1, k2] });
    
    // Set score badge
    if (scoreBadge) {
        scoreBadge.className = `badge-tag score-badge score-${res.score}`;
        scoreBadge.innerHTML = `<i class="fa-solid fa-star"></i> Score: ${res.score} / 3 Điểm`;
        if (res.score === 3) {
            scoreBadge.style.background = 'rgba(16, 185, 129, 0.2)';
            scoreBadge.style.color = '#10b981';
            scoreBadge.style.borderColor = '#10b981';
        } else if (res.score === 2) {
            scoreBadge.style.background = 'rgba(2, 132, 199, 0.2)';
            scoreBadge.style.color = '#0284c7';
            scoreBadge.style.borderColor = '#0284c7';
        } else if (res.score === 1) {
            scoreBadge.style.background = 'rgba(245, 158, 11, 0.2)';
            scoreBadge.style.color = '#d97706';
            scoreBadge.style.borderColor = '#d97706';
        } else {
            scoreBadge.style.background = 'rgba(239, 68, 68, 0.2)';
            scoreBadge.style.color = '#ef4444';
            scoreBadge.style.borderColor = '#ef4444';
        }
    }

    if (msgBox) {
        msgBox.innerHTML = res.feedback;
    }

    // Reveal result box & models
    resultBox.style.display = 'block';
    if (modelsBox) modelsBox.style.display = 'block';

    if (res.score === 3) {
        triggerConfetti();
    }

    if (window.ProgressManager) {
        window.ProgressManager.saveScore('part1Exercises', `${lessonId}-${qIdx}`, {
            score: res.score,
            feedback: res.feedback,
            date: new Date().toISOString()
        });
    }
};

window.togglePracticeAnswer = function(lessonId, qIdx) {
    const modelsBox = document.getElementById(`prac-models-${lessonId}-${qIdx}`);
    const resultBox = document.getElementById(`prac-result-${lessonId}-${qIdx}`);
    const btn = document.getElementById(`prac-toggle-btn-${lessonId}-${qIdx}`);
    if (!modelsBox || !resultBox) return;

    if (resultBox.style.display === 'none' || !resultBox.style.display) {
        resultBox.style.display = 'block';
        modelsBox.style.display = 'block';
        if (btn) btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Ẩn câu mẫu & Từ vựng';
    } else {
        resultBox.style.display = 'none';
        if (btn) btn.innerHTML = '<i class="fa-solid fa-eye"></i> Xem câu mẫu & Từ vựng';
    }
};



// ==========================================
// 4. UNSCRAMBLE GAME ENGINE
// ==========================================
function getUnscrambleHTML() {
    return `
        <div class="game-container">
            <div class="game-header">
                <div class="game-title"><i class="fa-solid fa-puzzle-piece" style="color: var(--color-cyan);"></i> Sắp Xếp Câu Chuẩn Trật Tự (S - V - O)</div>
                <div class="game-progress-badge" id="unscrambleProgress">Câu 1 / ${UNSCRAMBLE_EXERCISES.length}</div>
            </div>

            <div class="vietnamese-hint-box">
                <i class="fa-solid fa-lightbulb" style="color: var(--color-gold);"></i>
                <div><strong>Nghĩa tiếng Việt gợi ý:</strong> <span id="unscrambleVietnamese"></span></div>
            </div>

            <p style="font-size: 0.95rem; font-weight: 700; color: var(--text-muted); margin-bottom: 10px;">Nhấp vào các từ để ghép thành câu hoàn chỉnh:</p>
            <div class="word-drop-area" id="wordDropArea">
                <span style="color: var(--text-muted); font-size: 1rem;" id="dropPlaceholder">Nhấp từ ở bên dưới để đưa vào đây...</span>
            </div>

            <p style="font-size: 0.95rem; font-weight: 700; color: var(--text-muted); margin-bottom: 10px;">Ngân hàng từ:</p>
            <div class="word-pool-area" id="wordPoolArea"></div>

            <div class="game-controls">
                <button class="btn btn-secondary" id="unscrambleResetBtn" style="background: rgba(255, 255, 255, 0.06); color: var(--text-primary); border: 1px solid var(--border-color); padding: 11px 22px; border-radius: 12px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-arrow-rotate-left"></i> Làm lại</button>
                <button class="btn btn-primary" id="unscrambleCheckBtn" style="background: linear-gradient(135deg, var(--color-cyan), var(--color-purple)); color: white; border: none; padding: 11px 24px; border-radius: 12px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-check"></i> Kiểm tra</button>
                <button class="btn btn-primary" id="unscrambleNextBtn" style="display: none; background: linear-gradient(135deg, var(--color-success), var(--color-cyan)); color: white; border: none; padding: 11px 24px; border-radius: 12px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-forward"></i> Câu tiếp theo</button>
            </div>

            <div class="game-feedback-box" id="unscrambleFeedback"></div>
        </div>
    `;
}

function initUnscrambleGame() {
    loadUnscramblePuzzle(state.unscrambleIndex);

    document.getElementById('unscrambleResetBtn').addEventListener('click', () => {
        loadUnscramblePuzzle(state.unscrambleIndex);
    });

    document.getElementById('unscrambleCheckBtn').addEventListener('click', checkUnscrambleAnswer);
    document.getElementById('unscrambleNextBtn').addEventListener('click', () => {
        state.unscrambleIndex = (state.unscrambleIndex + 1) % UNSCRAMBLE_EXERCISES.length;
        loadUnscramblePuzzle(state.unscrambleIndex);
    });
}

function loadUnscramblePuzzle(index) {
    const puzzle = UNSCRAMBLE_EXERCISES[index];
    state.unscrambleWordsSelected = [];

    document.getElementById('unscrambleProgress').textContent = `Câu ${index + 1} / ${UNSCRAMBLE_EXERCISES.length}`;
    document.getElementById('unscrambleVietnamese').textContent = puzzle.vietnameseHint;
    document.getElementById('unscrambleFeedback').style.display = 'none';
    document.getElementById('unscrambleCheckBtn').style.display = 'inline-flex';
    document.getElementById('unscrambleNextBtn').style.display = 'none';

    renderUnscrambleAreas(puzzle);
}

function renderUnscrambleAreas(puzzle) {
    const dropArea = document.getElementById('wordDropArea');
    const poolArea = document.getElementById('wordPoolArea');

    dropArea.innerHTML = '';
    poolArea.innerHTML = '';

    if (state.unscrambleWordsSelected.length === 0) {
        dropArea.innerHTML = '<span style="color: var(--text-muted); font-size: 1rem;" id="dropPlaceholder">Nhấp từ ở bên dưới để đưa vào đây...</span>';
    } else {
        state.unscrambleWordsSelected.forEach((word, idx) => {
            const chip = document.createElement('div');
            chip.className = 'word-chip in-drop-area';
            chip.textContent = word;
            chip.addEventListener('click', () => {
                state.unscrambleWordsSelected.splice(idx, 1);
                renderUnscrambleAreas(puzzle);
            });
            dropArea.appendChild(chip);
        });
    }

    // Unselected words
    const remainingWords = [...puzzle.words];
    state.unscrambleWordsSelected.forEach(selectedWord => {
        const foundIdx = remainingWords.indexOf(selectedWord);
        if (foundIdx > -1) remainingWords.splice(foundIdx, 1);
    });

    remainingWords.forEach(word => {
        const chip = document.createElement('div');
        chip.className = 'word-chip';
        chip.textContent = word;
        chip.addEventListener('click', () => {
            state.unscrambleWordsSelected.push(word);
            renderUnscrambleAreas(puzzle);
        });
        poolArea.appendChild(chip);
    });
}

function checkUnscrambleAnswer() {
    const puzzle = UNSCRAMBLE_EXERCISES[state.unscrambleIndex];
    const feedbackBox = document.getElementById('unscrambleFeedback');
    const isCorrect = state.unscrambleWordsSelected.join(' ') === puzzle.correctOrder.join(' ');

    feedbackBox.style.display = 'block';
    if (isCorrect) {
        feedbackBox.className = 'game-feedback-box correct';
        feedbackBox.innerHTML = `
            <div style="font-weight: 800; font-size: 1.15rem; color: var(--color-success); margin-bottom: 8px;">
                <i class="fa-solid fa-circle-check"></i> Chính xác tuyệt đối!
            </div>
            <p style="margin-bottom: 8px;"><strong>Giải thích ngữ pháp:</strong> ${puzzle.explanation}</p>
        `;
        document.getElementById('unscrambleCheckBtn').style.display = 'none';
        document.getElementById('unscrambleNextBtn').style.display = 'inline-flex';
        triggerConfetti();
    } else {
        feedbackBox.className = 'game-feedback-box wrong';
        feedbackBox.innerHTML = `
            <div style="font-weight: 800; font-size: 1.15rem; color: var(--color-error); margin-bottom: 8px;">
                <i class="fa-solid fa-circle-xmark"></i> Chưa chính xác!
            </div>
            <p>Hãy chú ý trật tự Chủ ngữ &rarr; Động từ &rarr; Tân ngữ hoặc vị trí của cụm giới từ.</p>
        `;
    }
}

// ==========================================
// 5. SENTENCE UPGRADER VIEW
// ==========================================
function getUpgraderHTML() {
    let challengesHTML = UPGRADER_CHALLENGES.map(ch => `
        <div class="glass-panel mb-4" style="padding: 36px 40px; margin-bottom: 26px;">
            <h2 style="font-size: 1.45rem; margin-bottom: 20px; color: var(--color-cyan); font-family: var(--font-heading);">
                <i class="fa-solid fa-arrow-up-right-dots"></i> ${ch.title}
            </h2>
            <div class="upgrade-case-study">
                <div class="img-preview-box">
                    <img src="${ch.image}" alt="${ch.imageAlt}" class="lesson-img">
                    <div class="ets-keyword-tags mt-3" style="margin-top: 14px;">
                        <span class="ets-keyword-tag">${ch.keywords[0]}</span>
                        <span class="ets-keyword-tag">${ch.keywords[1]}</span>
                    </div>
                </div>
                <div class="upgrade-steps">
                    <div class="step-card" style="border-left: 4px solid #ef4444;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="level-tag l1">${ch.levels.level1.band}</span>
                        </div>
                        <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary); margin: 8px 0; font-family: var(--font-heading);">"${ch.levels.level1.sentence}"</div>
                        <p style="font-size: 0.95rem; color: var(--text-muted); margin-bottom: 0;">${ch.levels.level1.analysis}</p>
                    </div>

                    <div class="step-card" style="border-left: 4px solid var(--color-cyan);">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="level-tag l2">${ch.levels.level2.band}</span>
                        </div>
                        <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary); margin: 8px 0; font-family: var(--font-heading);">"${ch.levels.level2.sentence}"</div>
                        <p style="font-size: 0.95rem; color: var(--text-muted); margin-bottom: 0;">${ch.levels.level2.analysis}</p>
                    </div>

                    <div class="step-card" style="border-left: 4px solid var(--color-success); background: rgba(16, 185, 129, 0.08);">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span class="level-tag l3">${ch.levels.level3.band}</span>
                        </div>
                        <div style="font-size: 1.25rem; font-weight: 800; color: var(--color-success); margin: 8px 0; font-family: var(--font-heading);">"${ch.levels.level3.sentence}"</div>
                        <p style="font-size: 0.98rem; color: var(--text-primary); margin-bottom: 0;">${ch.levels.level3.analysis}</p>
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    return `
        <div class="upgrader-container">
            <div class="glass-panel mb-4" style="padding: 36px 40px; margin-bottom: 26px;">
                <div class="badge-tag ets-badge mb-2"><i class="fa-solid fa-chart-line"></i> THỬ THÁCH NÂNG CẤP CÂU</div>
                <h1 style="font-family: var(--font-heading); font-size: 2.1rem; color: var(--text-primary); margin-bottom: 10px;">Bí Quyết Chuyển Đổi Từ Band 1 Lên Band 3</h1>
                <p style="font-size: 1.05rem; line-height: 1.75; color: var(--text-secondary); margin-bottom: 0;">Học cách quan sát chi tiết bức tranh để thêm công cụ, vị trí, đặc điểm trực tiếp và đạt điểm số tối đa từ giám khảo ETS!</p>
            </div>
            ${challengesHTML}
        </div>
    `;
}

// ==========================================
// 6. ETS REAL SIMULATOR ENGINE (8:00 MINUTES)
// ==========================================
function getTestSimulatorHTML(test) {
    return `
        <div class="ets-simulator-container">
            <div class="ets-header-bar">
                <div class="ets-exam-title">
                    <i class="fa-solid fa-desktop" style="color: var(--color-cyan);"></i> ${test.title} (Questions 1 - 5)
                </div>
                <div class="ets-timer-box" id="etsTimerDisplay">
                    <i class="fa-solid fa-stopwatch"></i> 08:00
                </div>
            </div>

            <div class="ets-nav-tabs" id="etsQuestionTabs">
                ${test.questions.map((q, idx) => `
                    <button class="ets-tab-btn ${idx === 0 ? 'active' : ''}" data-qidx="${idx}">
                        Question ${idx + 1}
                    </button>
                `).join('')}
            </div>

            <div class="ets-body">
                <div class="ets-picture-column">
                    <div class="ets-img-wrapper">
                        <img id="etsCurrentImg" src="${test.questions[0].image}" alt="TOEIC Writing Question Picture" class="ets-img">
                    </div>
                    <div class="ets-keywords-box">
                        <div class="ets-keywords-title">Given Keywords (02 từ gợi ý):</div>
                        <div class="ets-keyword-tags" id="etsKeywordsList">
                            <span class="ets-keyword-tag">${test.questions[0].keywords[0]}</span>
                            <span class="ets-keyword-tag">${test.questions[0].keywords[1]}</span>
                        </div>
                    </div>
                </div>

                <div class="ets-writing-column">
                    <div class="ets-instruction-note">
                        <strong>Directions:</strong> Write ONE sentence based on the picture using the TWO words or phrases provided. You may change the forms of the words and you may use the words in any order.
                    </div>

                    <div class="ets-textarea-wrap">
                        <textarea id="etsAnswerInput" class="ets-textarea" placeholder="Type your sentence here... (e.g. The woman in a red uniform is scanning...)"></textarea>
                        <div class="ets-char-count" id="etsCharCount">0 words | 0 chars</div>
                    </div>

                    <div class="teacher-tip-box" style="margin-top: 0; padding: 14px 18px; font-size: 0.95rem;">
                        <i class="fa-solid fa-circle-exclamation"></i>
                        <div><strong>Quy định:</strong> Viết đúng 01 câu duy nhất, viết hoa chữ cái đầu và kết thúc bằng dấu chấm (<code>.</code>).</div>
                    </div>
                </div>
            </div>

            <div class="ets-footer-actions">
                <div>
                    <button class="btn btn-secondary" id="etsPrevBtn" style="visibility: hidden; background: rgba(255, 255, 255, 0.06); color: var(--text-primary); border: 1px solid var(--border-color); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i> Previous</button>
                </div>
                <div style="display: flex; gap: 12px;">
                    <button class="btn btn-secondary" id="etsNextBtn" style="background: rgba(255, 255, 255, 0.06); color: var(--text-primary); border: 1px solid var(--border-color); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer;">Next <i class="fa-solid fa-chevron-right"></i></button>
                    <button class="btn btn-primary" id="etsSubmitBtn" style="background: linear-gradient(135deg, var(--color-success), var(--color-cyan)); color: white; border: none; padding: 10px 24px; border-radius: 10px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-paper-plane"></i> Submit Test</button>
                </div>
            </div>
        </div>

        <!-- Results Modal -->
        <div class="results-modal" id="etsResultsModal">
            <div class="results-card">
                <div class="results-header">
                    <div class="badge-tag ets-badge mb-2">ETS WRITING SCORING REPORT</div>
                    <h2 style="font-family: var(--font-heading); font-size: 2.1rem; color: var(--text-primary); margin: 10px 0;">Báo Cáo Điểm Số & Đánh Giá Chi Tiết</h2>
                    <div class="score-summary-circle">
                        <div class="score-val" id="totalScoreVal">15</div>
                        <div class="score-label">/ 15 Điểm</div>
                    </div>
                    <p style="color: var(--text-muted); font-size: 1.05rem;">Đánh giá TOEIC Writing Task 1: <strong id="scaledBandScore" style="color: var(--color-cyan);">Band Tối Đa (Level 8-9)</strong></p>
                </div>
                <div id="resultsDetailList"></div>
                <div style="text-align: center; margin-top: 30px;">
                    <button class="btn btn-primary" id="closeResultsBtn" style="background: linear-gradient(135deg, var(--color-cyan), var(--color-purple)); color: white; border: none; padding: 12px 28px; border-radius: 12px; font-weight: 700; cursor: pointer;"><i class="fa-solid fa-check"></i> Đóng & Tiếp Tục Luyện Tập</button>
                </div>
            </div>
        </div>
    `;
}

function initTestSimulator(test) {
    state.exam.active = true;
    state.exam.testId = test.testId;
    state.exam.currentQuestionIndex = 0;

    // Restore saved exam answers if available
    const savedExam = window.ProgressManager ? ProgressManager.getExamDraft(test.testId) : null;
    if (savedExam && Array.isArray(savedExam) && savedExam.length === 5) {
        state.exam.answers = [...savedExam];
    } else {
        state.exam.answers = ["", "", "", "", ""];
    }
    state.exam.timeLeft = 480;

    if (state.exam.timerInterval) clearInterval(state.exam.timerInterval);

    // Timer Interval
    state.exam.timerInterval = setInterval(() => {
        if (state.exam.timeLeft > 0) {
            state.exam.timeLeft--;
            updateTimerDisplay();
        } else {
            clearInterval(state.exam.timerInterval);
            alert('Hết giờ làm bài 8:00 phút! Hệ thống đang tự động chấm điểm bài thi của bạn.');
            gradeAndShowResults(test);
        }
    }, 1000);

    updateTimerDisplay();
    loadQuestionView(test, 0);

    // Events
    const textarea = document.getElementById('etsAnswerInput');
    textarea.addEventListener('input', (e) => {
        state.exam.answers[state.exam.currentQuestionIndex] = e.target.value;
        updateCharCount(e.target.value);
        updateQuestionTabsStatus(test);
        if (window.ProgressManager) {
            window.ProgressManager.saveExamDraft(test.testId, state.exam.answers);
        }
    });

    document.querySelectorAll('.ets-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-qidx'));
            loadQuestionView(test, idx);
        });
    });

    document.getElementById('etsPrevBtn').addEventListener('click', () => {
        if (state.exam.currentQuestionIndex > 0) {
            loadQuestionView(test, state.exam.currentQuestionIndex - 1);
        }
    });

    document.getElementById('etsNextBtn').addEventListener('click', () => {
        if (state.exam.currentQuestionIndex < 4) {
            loadQuestionView(test, state.exam.currentQuestionIndex + 1);
        }
    });

    document.getElementById('etsSubmitBtn').addEventListener('click', () => {
        if (confirm('Bạn có chắc chắn muốn nộp bài thi TOEIC Writing Task 1 ngay bây giờ?')) {
            clearInterval(state.exam.timerInterval);
            gradeAndShowResults(test);
        }
    });

    document.getElementById('closeResultsBtn').addEventListener('click', () => {
        document.getElementById('etsResultsModal').classList.remove('show');
    });
}

function updateTimerDisplay() {
    const timerDisplay = document.getElementById('etsTimerDisplay');
    if (!timerDisplay) return;

    const mins = Math.floor(state.exam.timeLeft / 60);
    const secs = state.exam.timeLeft % 60;
    const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    timerDisplay.innerHTML = `<i class="fa-solid fa-stopwatch"></i> ${formatted}`;

    if (state.exam.timeLeft <= 120) {
        timerDisplay.classList.add('warning-time');
    } else {
        timerDisplay.classList.remove('warning-time');
    }
}

function loadQuestionView(test, qIdx) {
    state.exam.currentQuestionIndex = qIdx;
    const q = test.questions[qIdx];

    document.getElementById('etsCurrentImg').src = q.image;
    document.getElementById('etsKeywordsList').innerHTML = `
        <span class="ets-keyword-tag">${q.keywords[0]}</span>
        <span class="ets-keyword-tag">${q.keywords[1]}</span>
    `;

    const textarea = document.getElementById('etsAnswerInput');
    textarea.value = state.exam.answers[qIdx] || '';
    updateCharCount(textarea.value);

    // Update Tab styling
    document.querySelectorAll('.ets-tab-btn').forEach((btn, idx) => {
        if (idx === qIdx) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    updateQuestionTabsStatus(test);

    // Update buttons
    const prevBtn = document.getElementById('etsPrevBtn');
    const nextBtn = document.getElementById('etsNextBtn');
    prevBtn.style.visibility = qIdx === 0 ? 'hidden' : 'visible';
    nextBtn.style.visibility = qIdx === 4 ? 'hidden' : 'visible';
}

function updateCharCount(text) {
    const charCountEl = document.getElementById('etsCharCount');
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    if (charCountEl) {
        charCountEl.textContent = `${words} words | ${chars} chars`;
    }
}

function updateQuestionTabsStatus(test) {
    document.querySelectorAll('.ets-tab-btn').forEach((btn, idx) => {
        if (state.exam.answers[idx] && state.exam.answers[idx].trim().length > 3) {
            btn.classList.add('completed');
        } else {
            btn.classList.remove('completed');
        }
    });
}

// Intelligent Scoring Algorithm
function gradeAndShowResults(test) {
    let totalScore = 0;
    let detailsHTML = '';

    test.questions.forEach((q, idx) => {
        const userAns = (state.exam.answers[idx] || '').trim();
        const scoreReport = evaluateSingleSentence(userAns, q);
        totalScore += scoreReport.score;

        detailsHTML += `
            <div class="q-review-item">
                <div class="q-review-header">
                    <h4 style="font-family: var(--font-heading); font-size: 1.15rem; color: var(--text-primary);">Question ${idx + 1} (${q.keywords.join(' / ')})</h4>
                    <span class="badge-tag score-badge score-${scoreReport.score}" style="background: rgba(0, 242, 254, 0.15); color: var(--color-cyan); border: 1px solid var(--color-cyan); padding: 4px 12px; border-radius: 20px; font-weight: 700;">Score: ${scoreReport.score} / 3 Điểm</span>
                </div>
                
                <div style="font-size: 0.92rem; color: var(--text-muted); margin-bottom: 4px;">Câu trả lời của bạn:</div>
                <div class="q-user-ans">"${userAns || '(Bỏ trống)'}"</div>
                
                <div class="feedback-analysis" style="font-size: 0.98rem; color: var(--text-primary); margin-bottom: 14px;">
                    <strong>Nhận xét:</strong> ${scoreReport.feedback}
                </div>

                <div class="sample-levels-box">
                    <div class="sample-row">
                        <div>
                            <strong style="color: #f87171;">Level 1 (Band 1):</strong>
                        </div>
                        <div style="margin-top: 4px;">${q.sampleLevel1}</div>
                    </div>
                    <div class="sample-row">
                        <div>
                            <strong style="color: var(--color-cyan);">Level 2 (Band 2):</strong>
                        </div>
                        <div style="margin-top: 4px;">${q.sampleLevel2}</div>
                    </div>
                    <div class="sample-row" style="background: rgba(16, 185, 129, 0.1); border: 1.5px solid var(--color-success);">
                        <div>
                            <strong style="color: var(--color-success);">Level 3 (Band 3 - Tối Đa):</strong>
                        </div>
                        <div style="margin-top: 4px; font-weight: 700; color: var(--text-primary); font-family: var(--font-heading);">${q.sampleLevel3}</div>
                    </div>
                </div>
            </div>
        `;
    });

    document.getElementById('totalScoreVal').textContent = totalScore;
    
    let bandText = 'Band 3 (Xuất Sắc - 180-200 TOEIC)';
    if (totalScore < 7) bandText = 'Band 1 (Cần Cải Thiện - <120 TOEIC)';
    else if (totalScore < 12) bandText = 'Band 2 (Khá - 130-170 TOEIC)';
    
    document.getElementById('scaledBandScore').textContent = bandText;
    document.getElementById('resultsDetailList').innerHTML = detailsHTML;
    document.getElementById('etsResultsModal').classList.add('show');

    if (totalScore >= 12) {
        triggerConfetti();
    }

    if (window.ProgressManager) {
        window.ProgressManager.saveScore('part1Exams', test.testId, {
            score: totalScore,
            date: new Date().toISOString()
        });
    }
}

function evaluateSingleSentence(userText, question) {
    if (!userText || userText.length < 5) {
        return { score: 0, feedback: "Câu bị bỏ trống hoặc quá ngắn, chưa đạt tiêu chuẩn chấm điểm của ETS." };
    }

    const lower = userText.toLowerCase();
    const k1 = question.keywords[0].toLowerCase();
    const k2 = question.keywords[1].toLowerCase();

    // Check keyword flexibility presence
    const hasK1 = checkKeywordFlexible(lower, k1);
    const hasK2 = checkKeywordFlexible(lower, k2);

    const hasPeriod = userText.endsWith('.') || userText.endsWith('!');
    const isSingleSentence = (userText.match(/\./g) || []).length <= 1;

    if (!hasK1 && !hasK2) {
        return { score: 0, feedback: `Chưa sử dụng cả 2 từ khóa gợi ý (${k1}, ${k2}).` };
    }

    if (!hasK1 || !hasK2) {
        return { score: 1, feedback: `Chỉ sử dụng 1 trong 2 từ khóa. Bị thiếu từ: <strong>${!hasK1 ? k1 : k2}</strong>.` };
    }

    if (!isSingleSentence) {
        return { score: 1, feedback: "Đề bài yêu cầu viết ĐÚNG 01 câu duy nhất. Bạn đã viết nhiều câu riêng biệt." };
    }

    // Evaluate grammar & sentence length
    const wordsCount = userText.split(/\s+/).length;
    if (wordsCount >= 10 && hasPeriod) {
        return { score: 3, feedback: "Xuất sắc! Câu đủ 2 từ khóa, cấu trúc phong phú, cụ thể hóa chi tiết và hoàn chỉnh ngữ pháp." };
    } else if (wordsCount >= 5) {
        return { score: 2, feedback: "Đạt yêu cầu! Câu sử dụng đúng 2 từ khóa và mô tả đúng tranh. Có thể nâng cấp thêm chi tiết để đạt điểm tối đa." };
    } else {
        return { score: 1, feedback: "Câu quá ngắn hoặc chưa hoàn chỉnh vị ngữ." };
    }
}

function checkKeywordFlexible(text, keyword) {
    if (text.includes(keyword)) return true;
    
    // Stemming checks for verbs & plurals
    const base = keyword.replace(/(ing|ed|s|es)$/, '');
    if (base.length >= 3 && text.includes(base)) return true;

    // Common irregular forms
    const irregulars = {
        'man': ['men'],
        'woman': ['women'],
        'person': ['people'],
        'sit': ['sat', 'sitting'],
        'stand': ['stood', 'standing'],
        'hold': ['held', 'holding'],
        'wear': ['wore', 'wearing', 'worn'],
        'carry': ['carried', 'carrying', 'carries'],
        'scan': ['scanned', 'scanning', 'scans'],
        'stack': ['stacked', 'stacking', 'stacks'],
        'box': ['boxes'],
        'child': ['children'],
        'shelf': ['shelves'],
        'hang': ['hung', 'hanging', 'hangs'],
        'shoes': ['shoe']
    };

    if (irregulars[keyword]) {
        for (let form of irregulars[keyword]) {
            if (text.includes(form)) return true;
        }
    }

    return false;
}

// Confetti Celebration
function triggerConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
    const colors = ['#00f2fe', '#a855f7', '#ec4899', '#3b82f6', '#f59e0b', '#10b981'];

    for (let i = 0; i < 100; i++) {
        pieces.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            size: Math.random() * 8 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            speedY: Math.random() * 4 + 2,
            speedX: Math.random() * 4 - 2,
            rotation: Math.random() * 360
        });
    }

    let frames = 0;
    function renderConfetti() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(p => {
            p.y += p.speedY;
            p.x += p.speedX;
            p.rotation += 2;
            ctx.fillStyle = p.color;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
        });

        frames++;
        if (frames < 180) {
            requestAnimationFrame(renderConfetti);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    renderConfetti();
}


// ==========================================
// EMAIL WRITING LAB INTERACTIVE FUNCTIONS
// ==========================================
const labTimers = {};

window.startLabTimer = function(labId, totalSeconds) {
    if (labTimers[labId] && labTimers[labId].interval) {
        clearInterval(labTimers[labId].interval);
    }

    let remaining = (labTimers[labId] && labTimers[labId].remaining > 0) ? labTimers[labId].remaining : totalSeconds;
    const display = document.getElementById(`lab-timer-${labId}`);
    if (!display) return;

    function renderTime() {
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        display.innerHTML = `<i class="fa-solid fa-stopwatch"></i> ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        if (remaining <= 120 && remaining > 0) {
            display.style.color = '#ef4444';
        }
    }
    renderTime();

    const interval = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
            clearInterval(interval);
            display.innerHTML = `<i class="fa-solid fa-bell"></i> Hết giờ 10:00!`;
            display.style.color = '#ef4444';
            alert(`⏰ HẾT GIỜ (10 PHÚT) CHO BÀI THI ${labId.toUpperCase()}!
Hãy dừng gõ và bấm "CHẤM ĐIỂM & ĐÁNH GIÁ" để kiểm tra bài viết của bạn.`);
        } else {
            renderTime();
        }
    }, 1000);

    labTimers[labId] = { interval, remaining };
};

window.resetLabTimer = function(labId, totalSeconds) {
    if (labTimers[labId] && labTimers[labId].interval) {
        clearInterval(labTimers[labId].interval);
    }
    labTimers[labId] = { interval: null, remaining: totalSeconds };
    const display = document.getElementById(`lab-timer-${labId}`);
    if (display) {
        display.innerHTML = `<i class="fa-solid fa-stopwatch"></i> ${Math.floor(totalSeconds / 60)}:00`;
        display.style.color = 'var(--color-gold)';
    }
};

window.updateLabWordCount = function(labId) {
    const input = document.getElementById(`lab-input-${labId}`);
    const badge = document.getElementById(`lab-count-${labId}`);
    if (!input || !badge) return;

    const text = input.value.trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    
    let statusText = `${words} từ`;
    if (words < 50) {
        statusText += ' (Cần viết thêm: tối thiểu ~80 từ)';
        badge.style.color = '#f59e0b';
    } else if (words >= 80 && words <= 120) {
        statusText += ' (Độ dài tối ưu 80-120 từ! 🎯)';
        badge.style.color = '#10b981';
    } else if (words > 120 && words <= 150) {
        statusText += ' (Tương đối dài, chú ý kiểm tra lỗi chính tả)';
        badge.style.color = '#00f2fe';
    } else {
        statusText += ' (Hơi dài so với chuẩn 10 phút, cẩn thận thiếu thời gian soát)';
        badge.style.color = '#ef4444';
    }
    badge.textContent = statusText;
};

window.toggleLabModel = function(labId) {
    const container = document.getElementById(`lab-result-${labId}`);
    if (!container) return;
    if (container.style.display === 'none' || container.style.display === '') {
        container.style.display = 'block';
        container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
        container.style.display = 'none';
    }
};

window.checkEmailLab = function(labId, expectedElements) {
    const input = document.getElementById(`lab-input-${labId}`);
    const feedbackBox = document.getElementById(`lab-feedback-${labId}`);
    if (!input || !feedbackBox) return;

    const text = input.value.trim();
    if (!text) {
        alert('Vui lòng gõ bài viết vào ô trước khi bấm Chấm điểm!');
        return;
    }

    const words = text.split(/\s+/).filter(Boolean).length;
    const lower = text.toLowerCase();

    const hasSalutation = /^(dear|hi|hello)\s+[a-z]+/im.test(text);
    const hasSignOff = /(sincerely|best regards|regards|warm regards|thank you|best|cheers)[\s,]+/i.test(text);

    let score = 4;
    let scoreFeedback = '';

    if (words < 50) {
        score = 2;
        scoreFeedback = 'Độ dài bài viết quá ngắn (< 50 từ). Bạn khó có thể đạt điểm tối đa nếu không diễn đạt đủ ý và cấu trúc câu đa dạng.';
    } else if (words < 70) {
        score = 3;
        scoreFeedback = 'Bài viết đạt yêu cầu cơ bản, tuy nhiên nên phát triển thêm chi tiết để đạt ngưỡng chuẩn 80-120 từ của Score 4.';
    } else {
        score = 4;
        scoreFeedback = 'Tuyệt vời! Độ dài bài viết rất chuẩn (80-120 từ), sẵn sàng cho band điểm tối đa Score 4!';
    }

    feedbackBox.style.display = 'block';
    feedbackBox.innerHTML = `
        <div class="exam-feedback-card" style="background: var(--bg-card); border: 2px solid ${score >= 4 ? '#10b981' : score === 3 ? '#00f2fe' : '#f59e0b'}; border-radius: 12px; padding: 20px; margin-top: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 1px dashed rgba(255,255,255,0.15); padding-bottom: 10px;">
                <span style="font-weight: 800; font-size: 1.15rem; color: ${score >= 4 ? '#10b981' : '#00f2fe'};"><i class="fa-solid fa-chart-simple"></i> KẾT QUẢ TỰ ĐÁNH GIÁ (DỰ BÁO: SCORE ${score}/4)</span>
                <span style="background: rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 700;">${words} words</span>
            </div>
            <div style="color: var(--text-secondary); font-size: 0.95rem; margin-bottom: 14px; line-height: 1.6;">${scoreFeedback}</div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 16px;">
                <div style="background: rgba(255,255,255,0.04); padding: 10px 14px; border-radius: 8px; border-left: 3px solid ${hasSalutation ? '#10b981' : '#ef4444'};"><div style="font-size: 0.8rem; color: #94a3b8;">Chào hỏi (Salutation)</div><div style="font-weight: 700; color: ${hasSalutation ? '#10b981' : '#ef4444'}; font-size: 0.9rem;">${hasSalutation ? '✅ Có lời chào chuẩn' : '⚠️ Thiếu "Dear Mr./Ms..."'}</div></div>
                <div style="background: rgba(255,255,255,0.04); padding: 10px 14px; border-radius: 8px; border-left: 3px solid ${hasSignOff ? '#10b981' : '#ef4444'};"><div style="font-size: 0.8rem; color: #94a3b8;">Chào kết (Sign-off)</div><div style="font-weight: 700; color: ${hasSignOff ? '#10b981' : '#ef4444'}; font-size: 0.9rem;">${hasSignOff ? '✅ Có ký tên / chào kết' : '⚠️ Thiếu "Sincerely / Best regards"'}</div></div>
                <div style="background: rgba(255,255,255,0.04); padding: 10px 14px; border-radius: 8px; border-left: 3px solid ${words >= 80 && words <= 130 ? '#10b981' : '#f59e0b'};"><div style="font-size: 0.8rem; color: #94a3b8;">Độ dài chuẩn ETS</div><div style="font-weight: 700; color: ${words >= 80 && words <= 130 ? '#10b981' : '#f59e0b'}; font-size: 0.9rem;">${words >= 80 && words <= 130 ? '✅ 80-120 từ tối ưu' : words < 80 ? '⚠️ Dưới 80 từ' : 'ℹ️ > 120 từ'}</div></div>
            </div>
            <div style="background: rgba(255,255,255,0.02); padding: 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);"><div style="font-size: 0.85rem; font-weight: 700; color: var(--color-gold); margin-bottom: 6px;"><i class="fa-solid fa-list-check"></i> Checklist các nhiệm vụ đề bài yêu cầu:</div><ul style="margin: 0; padding-left: 20px; font-size: 0.88rem; color: #cbd5e1; line-height: 1.6;">${(expectedElements || []).map(elem => `<li>${elem}</li>`).join('')}</ul></div>
            <div style="margin-top: 14px; text-align: right;"><button class="btn btn-secondary" style="font-size: 0.85rem;" onclick="toggleLabModel('${labId}')"><i class="fa-solid fa-eye"></i> Xem bài mẫu Score 4 để đối chiếu</button></div>
        </div>
    `;

    feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    if (score >= 4 && hasSalutation && hasSignOff && typeof triggerConfetti === 'function') {
        triggerConfetti();
    }

    if (window.ProgressManager) {
        window.ProgressManager.saveScore('part2Emails', labId, {
            score: score,
            words: words,
            date: new Date().toISOString()
        });
    }
};

window.toggleExamScreenshot = function(id) {
    const el = document.getElementById(`exam-screenshot-${id}`);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
};

window.toggleExamTranslation = function(id) {
    const el = document.getElementById('exam-trans-' + id);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
    if (el.style.display === 'block') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
};

window.toggleExamIdeas = function(id) {
    const el = document.getElementById('exam-ideas-' + id);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
    if (el.style.display === 'block') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
};

window.toggleExamOutline = function(id) {
    const el = document.getElementById(`exam-outline-${id}`);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
};

window.toggleExamModel = function(id) {
    const el = document.getElementById(`exam-model-${id}`);
    if (!el) return;
    el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
    if (el.style.display === 'block') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
};

// ============================================================================
// PROGRESS MANAGER & AUTO-SAVE ENGINE FOR TOEIC WRITING
// ============================================================================
const ProgressManager = {
    STORAGE_KEY: 'toeic_writing_progress',
    data: {
        system: "TOEIC_WRITING_MASTERCLASS",
        version: "2026.1",
        studentName: "Học Viên",
        lastSaved: new Date().toISOString(),
        lastSavedFormatted: "Vừa xong",
        drafts: {
            part1Exercises: {},
            part2Emails: {},
            part1Exams: {}
        },
        scores: {
            part1Exercises: {},
            part2Emails: {},
            part1Exams: {}
        }
    },
    saveTimeout: null,

    init() {
        this.load();
        this.attachGlobalInputListener();
        this.restoreAllVisibleInputs();
        this.updateUI();
    },

    load() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    this.data = {
                        system: parsed.system || "TOEIC_WRITING_MASTERCLASS",
                        version: parsed.version || "2026.1",
                        studentName: parsed.studentName || state.studentName || "Học Viên",
                        lastSaved: parsed.lastSaved || new Date().toISOString(),
                        lastSavedFormatted: parsed.lastSavedFormatted || this.formatDate(new Date()),
                        drafts: {
                            part1Exercises: (parsed.drafts && parsed.drafts.part1Exercises) || {},
                            part2Emails: (parsed.drafts && parsed.drafts.part2Emails) || {},
                            part1Exams: (parsed.drafts && parsed.drafts.part1Exams) || {}
                        },
                        scores: {
                            part1Exercises: (parsed.scores && parsed.scores.part1Exercises) || {},
                            part2Emails: (parsed.scores && parsed.scores.part2Emails) || {},
                            part1Exams: (parsed.scores && parsed.scores.part1Exams) || {}
                        }
                    };
                }
            } else {
                this.data.studentName = state.studentName || "Học Viên";
                this.data.lastSavedFormatted = this.formatDate(new Date());
            }
        } catch (e) {
            console.warn('ProgressManager load warning:', e);
        }
    },

    save(immediate = false) {
        if (immediate) {
            if (this.saveTimeout) clearTimeout(this.saveTimeout);
            this.executeSave();
        } else {
            if (this.saveTimeout) clearTimeout(this.saveTimeout);
            this.saveTimeout = setTimeout(() => {
                this.executeSave();
            }, 400);
        }
    },

    executeSave() {
        try {
            const now = new Date();
            this.data.lastSaved = now.toISOString();
            this.data.lastSavedFormatted = this.formatDate(now);
            this.data.studentName = state.studentName || this.data.studentName || "Học Viên";
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
            this.updateUI();
        } catch (e) {
            console.error('ProgressManager save error:', e);
        }
    },

    formatDate(date) {
        if (!(date instanceof Date)) date = new Date(date);
        const hours = String(date.getHours()).padStart(2, '0');
        const mins = String(date.getMinutes()).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${hours}:${mins} - ${day}/${month}/${year}`;
    },

    saveDraft(category, id, value) {
        if (!this.data.drafts[category]) {
            this.data.drafts[category] = {};
        }
        if (!value || value.trim() === '') {
            delete this.data.drafts[category][id];
        } else {
            this.data.drafts[category][id] = value;
        }
        this.save();
    },

    getDraft(category, id) {
        return (this.data.drafts[category] && this.data.drafts[category][id]) || '';
    },

    saveScore(category, id, scoreObj) {
        if (!this.data.scores[category]) {
            this.data.scores[category] = {};
        }
        this.data.scores[category][id] = scoreObj;
        this.save(true);
    },

    getExamDraft(testId) {
        return (this.data.drafts.part1Exams && this.data.drafts.part1Exams[testId]) || null;
    },

    saveExamDraft(testId, answersArray) {
        if (!this.data.drafts.part1Exams) {
            this.data.drafts.part1Exams = {};
        }
        this.data.drafts.part1Exams[testId] = [...answersArray];
        this.save();
    },

    attachGlobalInputListener() {
        document.addEventListener('input', (e) => {
            const target = e.target;
            if (!target || target.tagName !== 'TEXTAREA') return;

            const id = target.id;
            if (!id) return;

            // 1. Part 1 Practice Sentences (id: prac-input-2-1-1, etc.)
            if (id.startsWith('prac-input-')) {
                const key = id.replace('prac-input-', '');
                this.saveDraft('part1Exercises', key, target.value);
            }
            // 2. Part 2 Email Responses (id: lab-input-6-4-1, lab-input-q01, etc.)
            else if (id.startsWith('lab-input-')) {
                const key = id.replace('lab-input-', '');
                this.saveDraft('part2Emails', key, target.value);
            }
            // 3. Part 1 ETS Mock Test Simulator
            else if (id === 'etsAnswerInput' && state.exam && state.exam.active) {
                state.exam.answers[state.exam.currentQuestionIndex] = target.value;
                this.saveExamDraft(state.exam.testId, state.exam.answers);
            }
        });
    },

    restoreAllVisibleInputs() {
        // 1. Restore all prac-input-* in current DOM
        document.querySelectorAll('textarea[id^="prac-input-"]').forEach(ta => {
            const key = ta.id.replace('prac-input-', '');
            const saved = this.getDraft('part1Exercises', key);
            if (saved && ta.value !== saved) {
                ta.value = saved;
            }
        });

        // 2. Restore all lab-input-* in current DOM
        document.querySelectorAll('textarea[id^="lab-input-"]').forEach(ta => {
            const key = ta.id.replace('lab-input-', '');
            const saved = this.getDraft('part2Emails', key);
            if (saved && ta.value !== saved) {
                ta.value = saved;
                if (typeof window.updateLabWordCount === 'function') {
                    window.updateLabWordCount(key);
                }
            }
        });

        // 3. If in mock test, restore current question
        const etsTa = document.getElementById('etsAnswerInput');
        if (etsTa && state.exam && state.exam.active) {
            const testId = state.exam.testId;
            const savedAnswers = this.getExamDraft(testId);
            if (savedAnswers && savedAnswers[state.exam.currentQuestionIndex] !== undefined) {
                if (etsTa.value !== savedAnswers[state.exam.currentQuestionIndex]) {
                    etsTa.value = savedAnswers[state.exam.currentQuestionIndex];
                    if (typeof updateCharCount === 'function') {
                        updateCharCount(etsTa.value);
                    }
                }
            }
        }
    },

    calculateStats() {
        const p1Exercises = Object.keys(this.data.drafts.part1Exercises || {}).filter(k => (this.data.drafts.part1Exercises[k] || '').trim().length > 0);
        const p2Emails = Object.keys(this.data.drafts.part2Emails || {}).filter(k => (this.data.drafts.part2Emails[k] || '').trim().length > 0);
        
        let totalWords = 0;
        p1Exercises.forEach(k => {
            const txt = this.data.drafts.part1Exercises[k] || '';
            totalWords += txt.trim().split(/\s+/).filter(Boolean).length;
        });
        p2Emails.forEach(k => {
            const txt = this.data.drafts.part2Emails[k] || '';
            totalWords += txt.trim().split(/\s+/).filter(Boolean).length;
        });

        const p1Exams = this.data.drafts.part1Exams || {};
        Object.keys(p1Exams).forEach(tId => {
            const ansArr = p1Exams[tId] || [];
            ansArr.forEach(ans => {
                if (ans && ans.trim()) {
                    totalWords += ans.trim().split(/\s+/).filter(Boolean).length;
                }
            });
        });

        const totalItems = p1Exercises.length + p2Emails.length;
        return {
            part1Count: p1Exercises.length,
            part2Count: p2Emails.length,
            totalItems: totalItems,
            totalWords: totalWords,
            lastSavedFormatted: this.data.lastSavedFormatted || 'Vừa xong'
        };
    },

    updateUI() {
        const stats = this.calculateStats();
        
        // Sidebar count
        const sbCount = document.getElementById('sidebarProgressCount');
        if (sbCount) {
            sbCount.textContent = `${stats.totalItems} bài`;
        }

        // Modal fields
        const modalName = document.getElementById('progressModalStudentName');
        if (modalName) modalName.textContent = this.data.studentName || state.studentName || 'Học Viên';

        const modalSaved = document.getElementById('progressModalLastSaved');
        if (modalSaved) modalSaved.textContent = stats.lastSavedFormatted;

        const statP1 = document.getElementById('statPart1Count');
        if (statP1) statP1.textContent = stats.part1Count;

        const statP2 = document.getElementById('statPart2Count');
        if (statP2) statP2.textContent = stats.part2Count;

        const statWords = document.getElementById('statTotalWords');
        if (statWords) statWords.textContent = stats.totalWords;

        const summaryCount = document.getElementById('draftsSummaryCount');
        if (summaryCount) summaryCount.textContent = `${stats.totalItems} bài viết đã lưu`;

        // Render recent drafts
        this.renderDraftsList();
    },

    renderDraftsList() {
        const listEl = document.getElementById('recentDraftsList');
        if (!listEl) return;

        const items = [];
        const p1Exercises = this.data.drafts.part1Exercises || {};
        Object.keys(p1Exercises).forEach(key => {
            const val = p1Exercises[key] || '';
            if (val.trim()) {
                const words = val.trim().split(/\s+/).filter(Boolean).length;
                items.push({
                    type: 'Part 01 • Câu mô tả tranh',
                    id: key,
                    title: `Bài tập [${key}]: "${val.slice(0, 42)}${val.length > 42 ? '...' : ''}"`,
                    words: `${words} từ`
                });
            }
        });

        const p2Emails = this.data.drafts.part2Emails || {};
        Object.keys(p2Emails).forEach(key => {
            const val = p2Emails[key] || '';
            if (val.trim()) {
                const words = val.trim().split(/\s+/).filter(Boolean).length;
                const label = key.startsWith('q') ? `Đề thi thực chiến ${key.toUpperCase()}` : `Bài tập Lab [${key}]`;
                items.push({
                    type: 'Part 02 • Phản hồi Email',
                    id: key,
                    title: `${label}: "${val.slice(0, 42)}${val.length > 42 ? '...' : ''}"`,
                    words: `${words} từ`
                });
            }
        });

        if (items.length === 0) {
            listEl.innerHTML = `
                <div style="text-align: center; color: var(--text-muted); padding: 18px 0; font-size: 0.88rem;">
                    <i class="fa-solid fa-pen-nib" style="margin-right: 6px;"></i> Bạn chưa có bài viết nào được lưu. Hãy chọn một chủ điểm và bắt đầu viết câu nhé!
                </div>
            `;
            return;
        }

        // Show newest 15 items
        listEl.innerHTML = items.slice(-15).reverse().map(item => `
            <div class="draft-item-row">
                <div style="overflow: hidden;">
                    <span style="font-size: 0.72rem; font-weight: 800; color: var(--color-cyan); text-transform: uppercase; display: block; margin-bottom: 2px;">${item.type}</span>
                    <div class="draft-item-title">${item.title}</div>
                </div>
                <div class="draft-item-meta">
                    <span style="background: rgba(16, 185, 129, 0.15); color: #10b981; padding: 2px 8px; border-radius: 8px; font-weight: 700;">${item.words}</span>
                </div>
            </div>
        `).join('');
    }
};

window.ProgressManager = ProgressManager;

// ============================================================================
// MODAL CONTROLLER & IMPORT / EXPORT FUNCTIONS
// ============================================================================
window.openProgressBackupModal = function() {
    ProgressManager.updateUI();
    const overlay = document.getElementById('progressBackupOverlay');
    if (overlay) {
        overlay.style.display = 'flex';
    }
};

window.closeProgressBackupModal = function() {
    const overlay = document.getElementById('progressBackupOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
};

window.exportProgressJSON = function() {
    try {
        ProgressManager.data.lastSaved = new Date().toISOString();
        ProgressManager.data.lastSavedFormatted = ProgressManager.formatDate(new Date());
        ProgressManager.data.studentName = state.studentName || 'HocVien';
        ProgressManager.data.studentClass = state.studentClass || localStorage.getItem('toeic_student_class') || '';
        
        // Also capture flower garden if available
        try {
            const gardenData = localStorage.getItem('flower_garden_data_v1') || localStorage.getItem('flower_garden_toeic_v1');
            if (gardenData) {
                ProgressManager.data.flowerGarden = JSON.parse(gardenData);
            }
        } catch(e) {}

        const jsonStr = JSON.stringify(ProgressManager.data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const student = (state.studentName || 'HocVien').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '_');
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
        const fileName = `TOEIC_Writing_TienDo_${student}_${dateStr}.json`;

        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(a.href);

        showToast(`✅ Đã tải file sao lưu: ${fileName}! Hãy lưu trữ cẩn thận nhé!`, 'success');
    } catch (e) {
        console.error('Export progress error:', e);
        alert('⚠️ Có lỗi khi tạo file sao lưu: ' + e.message);
    }
};

window.copyProgressCode = function() {
    try {
        ProgressManager.data.lastSaved = new Date().toISOString();
        ProgressManager.data.studentName = state.studentName || 'HocVien';
        ProgressManager.data.studentClass = state.studentClass || localStorage.getItem('toeic_student_class') || '';
        const jsonStr = JSON.stringify(ProgressManager.data);
        const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
        const fullCode = `TOEIC_WRITING_BACKUP::${b64}`;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(fullCode).then(() => {
                showToast('📋 Đã sao chép mã sao lưu vào bộ nhớ tạm!', 'success');
            }).catch(() => {
                prompt('Vui lòng sao chép toàn bộ chuỗi mã sao lưu này:', fullCode);
            });
        } else {
            prompt('Vui lòng sao chép toàn bộ chuỗi mã sao lưu này:', fullCode);
        }
    } catch (e) {
        console.error('Copy progress code error:', e);
        alert('⚠️ Có lỗi xảy ra khi tạo mã sao lưu: ' + e.message);
    }
};

window.togglePasteCodeArea = function() {
    const area = document.getElementById('pasteCodeSection');
    if (!area) return;
    area.style.display = (area.style.display === 'none' || !area.style.display) ? 'block' : 'none';
    if (area.style.display === 'block') {
        const txt = document.getElementById('progressCodeTextarea');
        if (txt) txt.focus();
    }
};

window.handleProgressFileSelect = function(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            applyRestoredProgress(parsed);
            event.target.value = '';
        } catch (err) {
            alert('⚠️ File sao lưu không hợp lệ hoặc bị lỗi định dạng: ' + err.message);
        }
    };
    reader.readAsText(file);
};

window.importProgressFromCode = function() {
    const txt = document.getElementById('progressCodeTextarea');
    if (!txt || !txt.value.trim()) {
        alert('Vui lòng dán chuỗi mã sao lưu vào ô nhập!');
        return;
    }
    let raw = txt.value.trim();
    if (raw.startsWith('TOEIC_WRITING_BACKUP::')) {
        raw = raw.replace('TOEIC_WRITING_BACKUP::', '');
        try {
            const jsonStr = decodeURIComponent(escape(atob(raw)));
            const parsed = JSON.parse(jsonStr);
            applyRestoredProgress(parsed);
            txt.value = '';
            togglePasteCodeArea();
        } catch(e) {
            alert('⚠️ Mã sao lưu không đúng định dạng! Vui lòng kiểm tra lại.');
        }
    } else {
        try {
            const parsed = JSON.parse(raw);
            applyRestoredProgress(parsed);
            txt.value = '';
            togglePasteCodeArea();
        } catch(e) {
            alert('⚠️ Mã sao lưu không đúng định dạng! Vui lòng kiểm tra lại.');
        }
    }
};

function applyRestoredProgress(parsed) {
    if (!parsed || typeof parsed !== 'object') {
        alert('⚠️ Dữ liệu sao lưu không hợp lệ!');
        return;
    }

    const student = parsed.studentName || 'Học Viên';
    const stats = {
        p1: Object.keys((parsed.drafts && parsed.drafts.part1Exercises) || {}).length,
        p2: Object.keys((parsed.drafts && parsed.drafts.part2Emails) || {}).length
    };

    const confirmMsg = `XÁC NHẬN KHÔI PHỤC TIẾN ĐỘ:\n\n` +
        `• Học viên: ${student}\n` +
        `• Part 01 đã lưu: ${stats.p1} câu\n` +
        `• Part 02 đã soạn: ${stats.p2} email\n` +
        `• Thời gian sao lưu: ${parsed.lastSavedFormatted || 'Không rõ'}\n\n` +
        `Bạn có chắc chắn muốn nạp dữ liệu này vào trình duyệt không?`;

    if (!confirm(confirmMsg)) {
        return;
    }

    ProgressManager.data = {
        system: "TOEIC_WRITING_MASTERCLASS",
        version: "2026.1",
        studentName: student,
        lastSaved: new Date().toISOString(),
        lastSavedFormatted: ProgressManager.formatDate(new Date()),
        drafts: {
            part1Exercises: (parsed.drafts && parsed.drafts.part1Exercises) || {},
            part2Emails: (parsed.drafts && parsed.drafts.part2Emails) || {},
            part1Exams: (parsed.drafts && parsed.drafts.part1Exams) || {}
        },
        scores: {
            part1Exercises: (parsed.scores && parsed.scores.part1Exercises) || {},
            part2Emails: (parsed.scores && parsed.scores.part2Emails) || {},
            part1Exams: (parsed.scores && parsed.scores.part1Exams) || {}
        }
    };

    // Update student name & class (preserve class if present in backup)
    state.studentName = student;
    localStorage.setItem('toeic_student_name', student);
    if (parsed.studentClass) {
        state.studentClass = parsed.studentClass;
        localStorage.setItem('toeic_student_class', parsed.studentClass);
        localStorage.setItem('studentClass', parsed.studentClass);
    }
    const sbName = document.getElementById('sidebarStudentName');
    if (sbName) sbName.textContent = student;
    const avatar = document.getElementById('profileAvatar');
    if (avatar) avatar.textContent = student.charAt(0).toUpperCase();

    // Restore flower garden if present
    if (parsed.flowerGarden) {
        try {
            localStorage.setItem('flower_garden_data_v1', JSON.stringify(parsed.flowerGarden));
            localStorage.setItem('flower_garden_toeic_v1', JSON.stringify(parsed.flowerGarden));
        } catch(e) {}
    }

    ProgressManager.save(true);
    ProgressManager.restoreAllVisibleInputs();
    ProgressManager.updateUI();

    if (typeof triggerConfetti === 'function') {
        triggerConfetti();
    }

    showToast(`🎉 Đã khôi phục thành công! Đã nạp ${stats.p1 + stats.p2} bài viết của ${student}.`, 'success');
}

window.confirmResetProgress = function() {
    if (confirm('⚠️ BẠN CÓ CHẮC CHẮN MUỐN ĐẶT LẠI (RESET) TOÀN BỘ BÀI VIẾT KHÔNG?\n\nToàn bộ câu và email bạn đã soạn thảo trên máy này sẽ bị xóa để luyện lại từ đầu.\n\n(Khuyên bạn nên bấm "TẢI FILE SAO LƯU" trước khi reset để không bị mất dữ liệu!)')) {
        if (confirm('Xác nhận lần 2: Toàn bộ bài làm sẽ được làm mới về 0. Bạn có chắc không?')) {
            ProgressManager.data.drafts = {
                part1Exercises: {},
                part2Emails: {},
                part1Exams: {}
            };
            ProgressManager.data.scores = {
                part1Exercises: {},
                part2Emails: {},
                part1Exams: {}
            };
            ProgressManager.save(true);

            // Clear all textareas in DOM
            document.querySelectorAll('textarea[id^="prac-input-"], textarea[id^="lab-input-"], #etsAnswerInput').forEach(ta => {
                ta.value = '';
                if (ta.id.startsWith('lab-input-')) {
                    const key = ta.id.replace('lab-input-', '');
                    if (typeof window.updateLabWordCount === 'function') {
                        window.updateLabWordCount(key);
                    }
                }
            });

            ProgressManager.updateUI();
            showToast('🔄 Đã làm mới toàn bộ bài viết và tiến độ.', 'warning');
        }
    }
};
