package io.github.q894829927.neuraltide;

import static org.junit.Assert.*;

import android.content.pm.ActivityInfo;
import android.os.SystemClock;
import android.view.KeyEvent;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

@RunWith(AndroidJUnit4.class)
public class GameTest {
    private ActivityScenario<MainActivity> app;

    @Before public void open() throws Exception {
        app = ActivityScenario.launch(MainActivity.class);
        waitFor("!!document.querySelector('.start-buttons')");
    }

    @After public void close() {
        if (app != null) app.close();
    }

    private String js(String expression) throws Exception {
        ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
        app.onActivity(a -> a.game.evaluateJavascript(expression, result::offer));
        return result.poll(5, TimeUnit.SECONDS);
    }

    private void waitFor(String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 25000;
        do {
            if ("true".equals(js(expression))) return;
            SystemClock.sleep(150);
        } while (SystemClock.elapsedRealtime() < deadline);
        fail(expression + " / " + js("document.body.innerText.slice(-400)"));
    }

    private void click(String selector) throws Exception {
        String target = "document.querySelector(" + JSONObject.quote(selector) + ")";
        waitFor("!!" + target + " && !" + target + ".disabled");
        js(target + ".click()");
    }

    @Test public void offlinePlayAndResume() throws Exception {
        click(".start-buttons .new-start, .start-buttons [aria-label=单人游戏]");
        waitFor("!!document.querySelector('.setup-footer')");
        InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
        waitFor("!!document.querySelector('.start-buttons')");
        click(".start-buttons .new-start, .start-buttons [aria-label=单人游戏]");
        click(".setup-quick .minor");
        click(".setup-footer .primary");
        String bottomFits = "(() => {const r=document.querySelector('.end-turn')?.getBoundingClientRect();"
                + "return !!r && r.height>0 && r.top>=0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1})()";
        waitFor(bottomFits);
        app.onActivity(a -> a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE));
        waitFor("innerWidth > innerHeight && " + bottomFits);
        app.onActivity(a -> a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));
        waitFor("innerWidth < innerHeight && " + bottomFits);
        click(".end-turn");
        js("[...document.querySelectorAll('dialog[open] button')].find(b=>b.innerText.includes('确认结束'))?.click()");
        String save = "JSON.parse(localStorage.getItem('neural-tide:v1:save-0'))?.game";
        waitFor(save + "?.turn === 1");
        String seed = js(save + ".config.seed");
        app.recreate();
        click("[aria-label=继续经营]");
        click(".save-slot");
        waitFor(bottomFits);
        assertEquals(seed, js(save + ".config.seed"));
        assertEquals("1", js(save + ".turn"));
    }

}
