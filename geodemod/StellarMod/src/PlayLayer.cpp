
#include <Geode/Geode.hpp>
#include <Geode/modify/PlayLayer.hpp>

using namespace geode::prelude;

class $modify(MyPlayLayer, PlayLayer) {
    void destroyPlayer(PlayerObject* player, GameObject* object) {

        bool wasDead = this->m_playerDied;
        float percent = this->getCurrentPercent();

        PlayLayer::destroyPlayer(player, object);

        // Rejestrujemy tylko rzeczywistą zmianę stanu na martwy
        if (!wasDead && this->m_playerDied) {
            log::info("StellarMod: Death at {}%", percent);
        }
    }
};
