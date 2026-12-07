
#include <Geode/Geode.hpp>

using namespace geode::prelude;

#include <Geode/modify/MenuLayer.hpp>

class $modify(MyMenuLayer, MenuLayer) {
  bool init() {
    if (!MenuLayer::init()) {
      return false;
    }
		log::info("StellarMod: MenuLayer initialized!");
		auto menu = this->getChildByID("bottom-menu");
    if (menu) {
      auto myButton = CCMenuItemSpriteExtra::create(
      CCSprite::createWithSpriteFrameName("GJ_likeBtn_001.png"),
      this,
      menu_selector(MyMenuLayer::onMyButton)
    	);
			if (myButton) {
				myButton->setID("my-button");
				menu->addChild(myButton);
				menu->updateLayout();
			}
    }
    return true;
  }
  void onMyButton(CCObject*) {
    log::info("StellarMod: Button clicked!");
	}
};
