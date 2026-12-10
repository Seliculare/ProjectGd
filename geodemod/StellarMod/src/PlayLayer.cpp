
#include <Geode/Geode.hpp>
#include <Geode/modify/PlayLayer.hpp>

using namespace geode::prelude;

struct PlayerSession {
    std::string playerName;
    std::string levelName;
    std::vector<float> deaths;
    bool isPracticeMode = false;
    float playTime = 0.f;
};

class $modify(MyPlayLayer, PlayLayer) {
    struct Fields {
        PlayerSession session;
    };
    void logSession() {
        log::info("Player: {}", m_fields->session.playerName);
        log::info("Level: {}", m_fields->session.levelName);
        log::info("Practice: {}", m_fields->session.isPracticeMode);
        log::info("Play time: {}", m_fields->session.playTime);
        log::info("Deaths: {}", m_fields->session.deaths.size());
    }
    bool init(GJGameLevel* level, bool dontCreateObjects) {
        if (!PlayLayer::init(level, dontCreateObjects)) {
            return false;
        }

        m_fields->session.playerName = GameManager::sharedState()->m_playerName;
        if(m_level) {
            m_fields->session.levelName = m_level->m_levelName;
        } else {
            m_fields->session.levelName = "Unknown";
        }
        m_fields->session.isPracticeMode = m_isPracticeMode;
        return true;
    }
    void destroyPlayer(PlayerObject* player, GameObject* object) {

        bool wasDead = this->m_playerDied;
        float percent = this->getCurrentPercent();

        PlayLayer::destroyPlayer(player, object);

        // Rejestrujemy tylko rzeczywistą zmianę stanu na martwy
        if (!wasDead && this->m_playerDied) {
            m_fields->session.deaths.push_back(percent);
            log::info("StellarMod: Death at {}%", percent);
        }
    }
    void onQuit() {
        logSession();
        PlayLayer::onQuit();
    }
    void postUpdate(float dt) {
        if (m_isPracticeMode != m_fields->session.isPracticeMode) {
            logSession();
            m_fields->session.playTime = 0.f;
            m_fields->session.deaths.clear();
            m_fields->session.isPracticeMode = m_isPracticeMode;
        }
        PlayLayer::postUpdate(dt);

        if (!m_isPaused) {
            m_fields->session.playTime += dt;
        }
    }
};