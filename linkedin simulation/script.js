// Initial Data Setup
function initializeStorage() {
    if (!localStorage.getItem('users')) localStorage.setItem('users', JSON.stringify([]));
    if (!localStorage.getItem('posts')) localStorage.setItem('posts', JSON.stringify([]));
    if (!localStorage.getItem('companies')) localStorage.setItem('companies', JSON.stringify([]));
    if (!localStorage.getItem('jobs')) localStorage.setItem('jobs', JSON.stringify([]));
}

// Helpers
function getStorage(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getLoggedInUser() {
    return JSON.parse(sessionStorage.getItem('currentUser'));
}

function setLoggedInUser(user) {
    sessionStorage.setItem('currentUser', JSON.stringify(user));
}

// Core Functions
function register(name, email, password) {
    const users = getStorage('users');
    if (users.find(u => u.email === email)) {
        return { success: false, message: "Email already exists" };
    }
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        skills: [],
        connections: [],
        posts: []
    };
    users.push(newUser);
    setStorage('users', users);
    return { success: true, user: newUser };
}

function login(email, password) {
    const users = getStorage('users');
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        setLoggedInUser(user);
        return { success: true, user };
    }
    return { success: false, message: "Invalid credentials" };
}

function logout() {
    sessionStorage.removeItem('currentUser');
}

// Profile Management
function addSkill(skill) {
    const currentUser = getLoggedInUser();
    if (!currentUser) return false;
    
    const users = getStorage('users');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1 && !users[userIndex].skills.includes(skill)) {
        users[userIndex].skills.push(skill);
        setStorage('users', users);
        setLoggedInUser(users[userIndex]);
        return true;
    }
    return false;
}

// Connections
function sendConnection(targetUserId) {
    const currentUser = getLoggedInUser();
    if (!currentUser || currentUser.id === targetUserId) return false;

    const users = getStorage('users');
    const targetUser = users.find(u => u.id === targetUserId);
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    
    if (targetUser && userIndex !== -1) {
        // Add "pending" to target's received requests
        if (!targetUser.connections.find(c => c.userId === currentUser.id)) {
            targetUser.connections.push({ userId: currentUser.id, status: 'pending' });
            
            // Add "sent" to current user's requests so it stays saved
            users[userIndex].connections.push({ userId: targetUserId, status: 'sent' });
            
            setStorage('users', users);
            setLoggedInUser(users[userIndex]);
            return true;
        }
    }
    return false;
}

function acceptConnection(requesterId) {
    const currentUser = getLoggedInUser();
    if (!currentUser) return false;

    const users = getStorage('users');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    const requesterIndex = users.findIndex(u => u.id === requesterId);

    if (userIndex !== -1 && requesterIndex !== -1) {
        // Change receiver's connection status to accepted
        const conn = users[userIndex].connections.find(c => c.userId === requesterId);
        if (conn) {
            conn.status = 'accepted';
            
            // Change requester's connection status to accepted
            const requesterConn = users[requesterIndex].connections.find(c => c.userId === currentUser.id);
            if (requesterConn) {
                requesterConn.status = 'accepted';
            } else {
                users[requesterIndex].connections.push({ userId: currentUser.id, status: 'accepted' });
            }
            
            setStorage('users', users);
            setLoggedInUser(users[userIndex]);
            return true;
        }
    }
    return false;
}

// Posts
function addPost(content) {
    const currentUser = getLoggedInUser();
    if (!currentUser) return false;

    const posts = getStorage('posts');
    const newPost = {
        id: Date.now(),
        userId: currentUser.id,
        content,
        likes: []
    };
    posts.unshift(newPost); // Add to top
    setStorage('posts', posts);

    // Add post reference to user
    const users = getStorage('users');
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    users[userIndex].posts.push(newPost.id);
    setStorage('users', users);
    setLoggedInUser(users[userIndex]);

    return true;
}

// Companies & Jobs
function addCompany(name) {
    const companies = getStorage('companies');
    const newCompany = { id: Date.now(), name, jobs: [] };
    companies.push(newCompany);
    setStorage('companies', companies);
    return newCompany;
}

function addJob(companyId, title, description = '', salary = '') {
    const jobs = getStorage('jobs');
    const companies = getStorage('companies');
    const companyIndex = companies.findIndex(c => c.id === companyId);
    
    if (companyIndex !== -1) {
        const newJob = { id: Date.now(), title, companyId, description, salary, applicants: [] };
        jobs.push(newJob);
        companies[companyIndex].jobs.push(newJob.id);
        setStorage('jobs', jobs);
        setStorage('companies', companies);
        return newJob;
    }
    return null;
}

function applyJob(jobId) {
    const currentUser = getLoggedInUser();
    if (!currentUser) return false;

    const jobs = getStorage('jobs');
    const jobIndex = jobs.findIndex(j => j.id === jobId);
    
    if (jobIndex !== -1 && !jobs[jobIndex].applicants.includes(currentUser.id)) {
        jobs[jobIndex].applicants.push(currentUser.id);
        setStorage('jobs', jobs);
        return true;
    }
    return false;
}

// Additional Functions
function getMyConnections() {
    const currentUser = getLoggedInUser();
    if (!currentUser) return [];
    
    const users = getStorage('users');
    const currentUserData = users.find(u => u.id === currentUser.id);
    const acceptedIds = currentUserData.connections.filter(c => c.status === 'accepted').map(c => c.userId);
    
    return users.filter(u => acceptedIds.includes(u.id));
}

function getMyPosts() {
    const currentUser = getLoggedInUser();
    if (!currentUser) return [];
    
    const posts = getStorage('posts');
    return posts.filter(p => p.userId === currentUser.id);
}

function getUserProfileById(id) {
    const users = getStorage('users');
    return users.find(u => u.id === id);
}

function searchUsers(keyword) {
    const users = getStorage('users');
    const lowerKeyword = keyword.toLowerCase();
    return users.filter(u => u.name.toLowerCase().includes(lowerKeyword) || u.email.toLowerCase().includes(lowerKeyword));
}

function filterUsersBySkill(skill) {
    const users = getStorage('users');
    const lowerSkill = skill.toLowerCase();
    return users.filter(u => u.skills.some(s => s.toLowerCase() === lowerSkill));
}

function searchJobs(keyword) {
    const jobs = getStorage('jobs');
    const lowerKeyword = keyword.toLowerCase();
    return jobs.filter(j => j.title.toLowerCase().includes(lowerKeyword));
}

function filterJobsByCompany(companyId) {
    const jobs = getStorage('jobs');
    return jobs.filter(j => j.companyId === companyId);
}

// Initialize on load
initializeStorage();